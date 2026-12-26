import { redisCatalog } from '../../worker/lib/redisCatalog';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createTestContext, integrationSkipReason, type TestContext } from '../support/testApp';

describe('traffic and service usage', { skip: integrationSkipReason }, () => {
  let t: TestContext;
  const entries = new Map<string, Response>();
  let offline = false;
  const redis = new Map<string, string>();
  const cache = redisCatalog({ url: 'https://redis.example', token: 'test' }, async (_, init) => {
    if (offline) throw new Error('offline');
    const [cmd, key, value, mode, ttl] = JSON.parse(String(init?.body));
    if (cmd === 'GET') return Response.json({ result: redis.get(key) ?? null });
    if (cmd === 'SET' && mode === 'EX' && ttl === '30') redis.set(key, value);
    return Response.json({ result: 'OK' });
  });
  before(async () => {
    t = await createTestContext({}, undefined, {
      async match(key) {
        if (offline) throw new Error('unavailable');
        return entries.get(String((key as Request).url))?.clone();
      },
      async put(key, value) {
        if (offline) throw new Error('unavailable');
        entries.set((key as Request).url, value);
      },
    }, cache);
  });
  after(async () => { await t?.close(); });

  it('reuses public reads without sharing visitor headers, filtered results or failures', async () => {
    const first = t.browser();
    const second = t.browser('192.0.2.5');
    for (const path of ['/api/products', '/api/products?pageSize=24&page=1', '/api/collections', '/api/site-text']) {
      const a = await first.get(path);
      const b = await second.get(path);
      assert.equal(a.headers.get('x-catalog-cache'), 'MISS');
      assert.equal(b.headers.get('x-catalog-cache'), 'HIT');
      assert.notEqual(a.headers.get('x-correlation-id'), b.headers.get('x-correlation-id'));
      assert.deepEqual(b.body, a.body);
      assert.equal(b.headers.get('set-cookie'), null);
    }
    const filtered = await first.get('/api/products?search=mouse');
    assert.equal(filtered.headers.get('x-catalog-cache'), null);
    assert.equal((await first.get('/api/products?pageSize=0')).status, 400);
    assert.equal(entries.size, 4);
    assert.equal(redis.size, 4);
    entries.clear();
    const shared = await second.get('/api/products?pageSize=24&page=1');
    assert.equal(shared.headers.get('x-catalog-cache'), 'REDIS');
    assert.equal(shared.headers.get('x-has-more'), 'false');
    assert.equal((await first.get('/api/products?pageSize=24&page=1')).headers.get('x-catalog-cache'), 'HIT');
    offline = true;
    try {
      assert.equal((await first.get('/api/products')).status, 200);
      assert.match((await first.get('/')).headers.get('cache-control')!, /max-age=15/);
    } finally { offline = false; }
  });

  it('rejects foreign contexts even with owner cookies and protects fresh readings', async () => {
    const path = '/api/admin/analytics/usage';
    assert.equal((await t.browser().get(path)).status, 401);
    const { browser } = await t.setupOwner();
    for (const site of ['cross-site', 'same-site']) {
      const denied = await browser.get(path, { headers: { 'sec-fetch-site': site } });
      assert.equal(denied.status, 403);
      assert.equal(denied.headers.get('cache-control'), 'no-store');
    }
    const plain = await browser.request('POST', '/api/admin/products', { raw: '{}', headers: { 'content-type': 'text/plain' } });
    assert.equal(plain.status, 415);
    const r = await browser.get(path);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    assert.equal(r.headers.get('cross-origin-resource-policy'), 'same-origin');
    assert.ok(r.body.databaseMB > 0);
    assert.equal(r.body.workers, null);
    assert.equal(r.body.commands, null);
    assert.equal(r.body.credits, null);
    for (let i = 1; i < 6; i++) assert.equal((await browser.get(path)).status, 200);
    assert.equal((await browser.get(path)).status, 429);
  });
});
