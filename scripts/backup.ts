import { dump } from './snapshot';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, statSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';

const { BACKUP_DATABASE_URL, BACKUP_BUCKET, BACKUP_RECIPIENT, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN } = process.env;
if (!BACKUP_DATABASE_URL || !BACKUP_BUCKET?.match(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/)
  || !BACKUP_RECIPIENT?.match(/^age1[a-z0-9]{58}$/) || !CLOUDFLARE_ACCOUNT_ID || !CLOUDFLARE_API_TOKEN) {
  throw new Error('Missing or invalid backup configuration.');
}
function database() {
  try {
    const url = new URL(BACKUP_DATABASE_URL!);
    if (url.hostname.endsWith('.neon.tech') && !url.hostname.includes('-pooler.')) return url;
  } catch { /* never echo credentials */ }
  throw new Error('Use a direct Neon database URL.');
}
const dir = mkdtempSync(join(tmpdir(), 'hub-backup-'));
try {
  const file = join(dir, 'snapshot.dump');
  const cipher = file + '.age';
  const copy = join(dir, 'download.age');
  const key = BACKUP_BUCKET + '/postgres/' + new Date().toISOString().replaceAll(':', '-') + '-' + randomUUID() + '.dump.age';
  dump(database(), file);
  execFileSync('age', ['-r', BACKUP_RECIPIENT, '-o', cipher, file], { env: { PATH: process.env.PATH }, timeout: 120_000 });
  rmSync(file);
  if (statSync(cipher).size > 300 * 1024 ** 2) throw new Error('Snapshot exceeds Wrangler upload limit.');
  for (const [op, path] of [['put', cipher], ['get', copy]] as const) {
    execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'r2', 'object', op, key, '--remote', '--file', path], {
      env: { PATH: process.env.PATH, HOME: process.env.HOME, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN,
        WRANGLER_SEND_METRICS: 'false', CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false' },
      timeout: 180_000, stdio: ['ignore', 'inherit', 'inherit'],
    });
  }
  const digest = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
  const checksum = digest(cipher);
  if (checksum !== digest(copy)) throw new Error('Backup verification failed.');
  console.info({ event: 'backup.verified', key, sha256: checksum });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
