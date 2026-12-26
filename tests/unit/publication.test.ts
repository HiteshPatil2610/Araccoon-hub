import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test, type TestContext } from 'node:test';

const checker = resolve('scripts/publication.ts');

function fixture(t: TestContext) {
  const cwd = mkdtempSync(join(tmpdir(), 'hub-guard-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const env = { ...process.env };
  for (const key of Object.keys(env)) if (key.startsWith('GIT_')) delete env[key];
  const git = (...args: string[]) => execFileSync('git', args, { cwd, env, stdio: 'pipe' });
  const check = (mode: string) => spawnSync(process.execPath, [checker, mode], { cwd, env, encoding: 'utf8' });
  const write = (name: string, data: string) => writeFileSync(join(cwd, name), data);
  return { cwd, git, check, write };
}

test('publication guard checks the index even after an unstaged edit and redacts matches', t => {
  const { git, check, write } = fixture(t);
  git('init', '-q');
  write('.env.example', 'API_TOKEN=');
  git('add', '.env.example');
  assert.equal(check('--index').status, 0);
  const fake = 'ghp_' + 'a'.repeat(36);
  write('notes.txt', fake);
  write('recovery.agekey', 'test');
  write('.env.staging', 'test');
  git('add', '-f', 'notes.txt', 'recovery.agekey', '.env.staging');
  write('notes.txt', 'safe');
  const blocked = check('--index');
  assert.equal(blocked.status, 1);
  for (const name of ['notes.txt', 'recovery.agekey', '.env.staging']) assert.ok(blocked.stderr.includes(name));
  assert.ok(!(blocked.stdout + blocked.stderr).includes(fake));
});

test('browser artifact guard rejects internal files, inline maps and private credentials', t => {
  const { cwd, check, write } = fixture(t);
  mkdirSync(join(cwd, 'public', 'art'), { recursive: true });
  mkdirSync(join(cwd, 'dist/client/assets'), { recursive: true });
  write('public/art/product.webp', 'image');
  write('dist/client/assets/index.js', 'export {};');
  assert.equal(check('--assets').status, 0);
  write('dist/client/assets/index.js', '//# sourceMappingURL=data:application/json;base64,AA==');
  write('public/private.ts', 'test');
  write('dist/client/index.js.map', 'test');
  write('public/theme.js', 'ghp_' + 'b'.repeat(36));
  const blocked = check('--assets');
  assert.equal(blocked.status, 1);
  for (const path of ['assets/index.js', 'index.js.map', 'private.ts', 'theme.js']) assert.ok(blocked.stderr.includes(path));
});
