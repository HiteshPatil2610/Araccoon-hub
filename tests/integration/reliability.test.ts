import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createTestContext, integrationSkipReason, ORIGIN, assertDisposableUrl } from '../support/testApp';
import { probe } from '../../scripts/release';
import { dump, postgres } from '../../scripts/snapshot';
import type { Telemetry } from '../../worker/lib/reliability';

test('release checks exercise real health SQL, products and rendered home with safe telemetry', { skip: integrationSkipReason }, async t => {
  const logs: Record<string, unknown>[] = [];
  const points: unknown[] = [];
  const spans: string[] = [];
  const telemetry: Telemetry = {
    version: 'stable', log: data => logs.push(data), record: point => points.push(point),
    span(name, run) {
      spans.push(name);
      return run({ spanContext: () => ({ traceId: 'abc' }), setAttribute() {} });
    },
  };
  const ctx = await createTestContext({}, undefined, undefined, undefined, undefined, { telemetry });
  t.after(() => ctx.close());
  const request: typeof fetch = async url => ctx.app.request(String(url));
  assert.ok(await probe(ORIGIN, 'stable', request));
  assert.equal(await probe(ORIGIN, 'stale', request), false);
  const res = await ctx.browser().get('/api/products?search=private-query');
  assert.equal(res.status, 200);
  assert.ok(spans.includes('db.query'));
  assert.equal(logs.at(-1)?.traceId, 'abc');
  assert.equal(logs.at(-1)?.correlationId, res.headers.get('x-correlation-id'));
  assert.equal(logs.at(-1)?.route, '/api/products');
  assert.equal(points.length, 5);
  assert.doesNotMatch(JSON.stringify({ points, logs }), /private-query|SELECT|_probe/);
  telemetry.record = () => { throw new Error('unavailable'); };
  assert.equal((await ctx.browser().get('/api/health')).status, 200);
});

test('deadline returns a correlated 504 and rolls back an unfinished transaction', { skip: integrationSkipReason }, async t => {
  const logs: Record<string, unknown>[] = [];
  const ctx = await createTestContext({}, undefined, undefined, undefined, undefined, {
    apiTimeoutMs: 150, telemetry: { log: data => logs.push(data), record() {} },
  });
  t.after(() => ctx.close());
  let resume!: () => void;
  let finish!: () => void;
  const gate = new Promise<void>(resolve => { resume = resolve; });
  const done = new Promise<void>(resolve => { finish = resolve; });
  let inserted = false;
  ctx.app.get('/api/slow/:id', async c => {
    try {
      await c.get('db').tx(async tx => {
        await tx.query('INSERT INTO owners(email) VALUES ($1)', ['rollback@example.test']);
        inserted = true;
        await gate;
      });
    } finally { finish(); }
    return c.json({ ok: true });
  });
  const res = await ctx.browser().get('/api/slow/private-value');
  resume();
  assert.equal(res.status, 504);
  await done;
  assert.ok(inserted);
  assert.equal(res.body.correlationId, res.headers.get('x-correlation-id'));
  assert.equal(logs[0]?.status, 504);
  let cancelled = false;
  const stream = new ReadableStream({ cancel() { cancelled = true; } });
  const slowBody = new Request(ORIGIN + '/api/track', { method: 'POST', body: stream, duplex: 'half' } as RequestInit);
  assert.equal((await ctx.app.request(slowBody)).status, 504);
  assert.ok(cancelled);
  assert.equal(logs[0]?.route, '/api/slow/:id');
  assert.equal((await ctx.db.query('SELECT * FROM owners WHERE email=$1', ['rollback@example.test'])).rowCount, 0);
});

test('restore snapshot into an empty database without sessions or recovery codes', { skip: integrationSkipReason }, async t => {
  const ctx = await createTestContext();
  t.after(() => ctx.close());
  await ctx.setupOwner();
  const dir = mkdtempSync(join(tmpdir(), 'hub-restore-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, 'test.dump');
  const source = assertDisposableUrl(process.env.TEST_DATABASE_ADMIN_URL!, false);
  source.pathname = '/' + (await ctx.db.query<{ name: string }>('SELECT current_database() AS name')).rows[0]!.name;
  dump(assertDisposableUrl(source.href), file);
  const name = 'araccoon_test_' + crypto.randomUUID().replaceAll('-', '');
  await ctx.db.query('CREATE DATABASE ' + name);
  source.pathname = '/' + name;
  postgres('pg_restore', ['--exit-on-error', '--no-owner', '--no-privileges', '--dbname', name, file], assertDisposableUrl(source.href));
  const { createPoolDb } = await import('../../worker/db/db');
  const restored = createPoolDb(source.href);
  t.after(() => restored.close());
  assert.equal((await restored.query('SELECT * FROM owners')).rowCount, 1);
  for (const table of ['sessions', 'auth_challenges', 'owner_invites', 'recovery_codes']) {
    assert.equal((await restored.query('SELECT * FROM ' + table)).rowCount, 0);
  }
});
