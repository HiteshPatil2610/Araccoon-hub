import { insertProduct } from '../../worker/repo/products';
import { productInputSchema } from '../../shared/schemas';
import { VALID_PRODUCT } from '../support/testApp';
import { createHmac, pbkdf2Sync, randomBytes } from 'node:crypto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unstable_dev } from 'wrangler';
import { createTestContext, OWNER_EMAIL, SETUP_TOKEN, ORIGIN } from '../support/testApp';

// Use the built Worker and its actual RPC binding, isolated from .dev.vars and live resources.
test('local Worker runs password RPC and dispatches listing checks through Queues', async () => {
  const ctx = await createTestContext();
  const dir = mkdtempSync(join(tmpdir(), 'araccoon-rpc-'));
  let worker: Awaited<ReturnType<typeof unstable_dev>> | undefined;
  try {
    const { rows } = await ctx.db.query<{ name: string }>('SELECT current_database() AS name');
    const url = new URL(process.env.TEST_DATABASE_ADMIN_URL!);
    url.pathname = '/' + rows[0]!.name;
    // Local Hyperdrive requires a password even for the disposable trust-auth cluster.
    if (!url.password) url.password = 'test-only';
    const pepper = randomBytes(32).toString('hex');
    const root = 'dist/araccoon_hub';
    const { compatibility_date, compatibility_flags, durable_objects, migrations, queues } = JSON.parse(readFileSync(join(root, 'wrangler.json'), 'utf8'));
    const config = join(dir, 'wrangler.json');
    const script = join(dir, 'index.js');
    copyFileSync(join(root, 'index.js'), script);
    writeFileSync(config, JSON.stringify({
      name: 'araccoon-rpc-test', main: 'index.js', compatibility_date, compatibility_flags, durable_objects, migrations, queues,
      hyperdrive: [{ binding: 'HYPERDRIVE', id: '0'.repeat(32), localConnectionString: url.href }],
      vars: { ENVIRONMENT: 'test', RECOVERY_CODE_PEPPER: pepper, OWNER_EMAIL, OWNER_SETUP_TOKEN: SETUP_TOKEN, PASSKEY_ORIGIN: ORIGIN },
    }));
    worker = await unstable_dev(script, {
      config, local: true, ip: '127.0.0.1', port: 0, inspectorPort: 0, persist: false,
      bundle: false, logLevel: 'error', experimental: { watch: false, fileBasedRegistry: false },
    });
    const request = async (path: string, body: object, cookie?: string) => {
      const res = await worker!.fetch(path, {
        method: cookie ? 'PUT' : 'POST',
        headers: { origin: ORIGIN, 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
        body: JSON.stringify(body),
      });
      await res.text();
      return res;
    };
    const password = 'test passphrase one';
    const newPassword = 'test passphrase two';
    const login = (value: string) => request('/api/auth/password-login', { email: OWNER_EMAIL, password: value });
    assert.equal((await request('/api/auth/setup/password', { email: OWNER_EMAIL, setupToken: SETUP_TOKEN, password })).status, 200);
    assert.equal((await login('wrong passphrase')).status, 401);
    const auth = await login(password);
    assert.equal(auth.status, 200);
    const cookie = auth.headers.get('set-cookie')?.split(';')[0];
    assert.ok(cookie);
    // An unresolvable short link must complete locally without calling Amazon.
    const product = await insertProduct(ctx.db, productInputSchema.parse({
      ...VALID_PRODUCT, status: 'published', affiliateUrl: 'https://amzn.to/test',
    }));
    const queued = await worker.fetch('/api/admin/products/check-links', {
      method: 'POST', headers: { origin: ORIGIN, 'content-type': 'application/json', cookie }, body: '{}',
    });
    assert.equal(queued.status, 202);
    assert.deepEqual(await queued.json(), { queued: 1 });
    const checked = async () => (await ctx.db.query(
      "SELECT id FROM products WHERE id=$1 AND link_status='unknown' AND link_checked_at IS NOT NULL", [product.id])).rowCount;
    for (let i = 0; i < 40 && !await checked(); i++) await new Promise(resolve => setTimeout(resolve, 250));
    assert.equal(await checked(), 1);
    assert.equal((await request('/api/admin/password', { currentPassword: password, newPassword }, cookie)).status, 200);
    assert.equal((await login(password)).status, 401);
    assert.equal((await login(newPassword)).status, 200);
    // The deployed runtime must still be able to verify and upgrade a pre-Argon2 account.
    const salt = randomBytes(16);
    const input = createHmac('sha256', pepper).update('password|' + newPassword).digest('hex');
    const hash = pbkdf2Sync(input, salt, 100000, 32, 'sha256').toString('base64url');
    const legacy = ['pbkdf2-sha256', '100000', salt.toString('base64url'), hash].join('$');
    await ctx.db.query('UPDATE owners SET password_hash = $1 WHERE email = $2', [legacy, OWNER_EMAIL]);
    assert.equal((await login(newPassword)).status, 200);
    const saved = await ctx.db.query<{ password_hash: string }>('SELECT password_hash FROM owners WHERE email = $1', [OWNER_EMAIL]);
    assert.ok(saved.rows[0]!.password_hash.startsWith('$argon2id$v=19$m=19456,t=2,p=1$'));
  } finally {
    await worker?.stop();
    await ctx.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
