import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

export function postgres(tool: 'pg_dump' | 'pg_restore', args: string[], url: URL) {
  const local = ['127.0.0.1', 'localhost'].includes(url.hostname);
  if (!['postgres:', 'postgresql:'].includes(url.protocol) || !/^\/[\w.-]+$/.test(url.pathname)) {
    throw new Error('Invalid backup database URL.');
  }
  const binary = process.env.PG_BIN ? join(process.env.PG_BIN, tool) : tool;
  const env = {
    PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP,
    PGHOST: url.hostname, PGPORT: url.port || '5432', PGDATABASE: url.pathname.slice(1),
    PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password),
    PGCONNECT_TIMEOUT: '10', PGSSLMODE: local ? 'disable' : 'verify-full',
    PGSSLROOTCERT: local ? undefined : '/etc/ssl/certs/ca-certificates.crt',
  };
  execFileSync(binary, ['--no-password', ...args], { env, timeout: 600_000, stdio: ['ignore', 'ignore', 'inherit'] });
}

export function dump(url: URL, file: string) {
  // Never revive previously expired or redeemed credentials.
  const transient = ['sessions', 'auth_challenges', 'owner_invites', 'recovery_codes'];
  postgres('pg_dump', ['--format=custom', '--no-owner', '--no-privileges', '--lock-wait-timeout=10s',
    ...transient.map(table => '--exclude-table-data=public.' + table), '--file', file], url);
  // Decode all data blocks before encrypting and uploading.
  postgres('pg_restore', ['--file=-', file], url);
}
