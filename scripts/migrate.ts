// Apply database migrations. You must say which database:
//   npm run db:migrate -- --target=dev    (DATABASE_URL_DEV, or the local cluster)
//   npm run db:migrate -- --target=prod   (DATABASE_URL — the live Neon branch)
import { createPoolDb } from '../worker/db/db';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { migrate } from '../worker/db/migrations';
import { describeUrl, devDatabaseUrl, loadEnv } from './env';

const target = process.argv.find(a => a.startsWith('--target='))?.split('=')[1];
const env = loadEnv();
if (target !== 'dev' && target !== 'prod') {
  console.error('Specify --target=dev or --target=prod.');
  process.exit(1);
}
const url = target === 'prod' ? env.DATABASE_URL : devDatabaseUrl(env);
if (!url) {
  console.error('DATABASE_URL is not set in .env.');
  process.exit(1);
}
if (target === 'prod' && env.LOCAL_RECOVERY_CHECK === '1') {
  if (process.platform !== 'win32' || !process.env.LOCALAPPDATA) throw new Error('Local recovery runner unavailable.');
  const runner = join(process.env.LOCALAPPDATA, 'RaccoonRecovery', 'daily.mjs');
  const database = new URL(url);
  const expected = database.hostname.replace('-pooler.', '.') + ':' + (database.port || '5432') + database.pathname;
  // Never pass the database password in process arguments. A failed drill aborts migration.
  execFileSync(process.execPath, [runner, '--target', expected], { stdio: 'inherit', timeout: 900_000 });
}
console.log(`Migrating ${target} database at ${describeUrl(url)} …`);
const db = createPoolDb(url);
try {
  const applied = await migrate(db, msg => console.log(`  ${msg}`));
  console.log(applied.length ? `Done (${applied.length} applied).` : 'Already up to date.');
} finally {
  await db.close();
}
