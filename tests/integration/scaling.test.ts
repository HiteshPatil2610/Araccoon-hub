import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Browser, createTestContext, integrationSkipReason, VALID_PRODUCT } from '../support/testApp';
import { processJob } from '../../worker/lib/jobs';

test('two replicas share sessions and commit each keyed action once', { skip: integrationSkipReason }, async t => {
  const ctx = await createTestContext();
  t.after(() => ctx.close());
  const { browser: first } = await ctx.setupOwner();
  const second = new Browser({ ...ctx, app: ctx.replica() });
  second.cookies = new Map(first.cookies);
  const headers = { 'Idempotency-Key': crypto.randomUUID() };
  const products = '/api/admin/products';
  const conversions = '/api/admin/analytics/conversions';
  const [a, b] = await Promise.all([first, second].map(client => client.post(products, VALID_PRODUCT, { headers })));
  assert.equal(a!.status, 201);
  assert.equal(b!.status, 201);
  assert.equal(a!.body.id, b!.body.id);
  assert.equal((await ctx.db.query('SELECT id FROM products')).rowCount, 1);
  const input = { productId: a!.body.id, amountCents: 200 };
  const results = await Promise.all(Array.from({ length: 8 }, (_, i) =>
    (i % 2 ? first : second).post(conversions, input, { headers })));
  assert.ok(results.every(r => r.status === 201 && r.body.id === results[0]!.body.id));
  assert.equal(results.filter(r => r.headers.has('Idempotency-Replayed')).length, 7);
  assert.equal((await ctx.db.query('SELECT id FROM conversions')).rowCount, 1);
  assert.equal((await second.post(conversions, { ...input, amountCents: 300 }, { headers })).status, 409);
  assert.equal((await first.post(conversions, input, { headers: { 'Idempotency-Key': 'bad' } })).status, 400);
  assert.equal((await first.del(conversions + '/' + results[0]!.body.id)).status, 200);
  assert.equal((await second.post(conversions, input, { headers })).status, 410);
  assert.equal((await ctx.db.query('SELECT id FROM conversions')).rowCount, 0);
});

test('job runs outside the request, retries outages and skips stale or referenced data', { skip: integrationSkipReason }, async t => {
  const ctx = await createTestContext();
  t.after(() => ctx.close());
  const { browser } = await ctx.setupOwner();
  const path = '/api/admin/products';
  const created = await browser.post(path, { ...VALID_PRODUCT, status: 'published' });
  assert.equal(created.status, 201);
  const run = await browser.post(path + '/check-links');
  assert.equal(run.status, 202);
  assert.equal(run.body.queued, 1);
  const job = ctx.jobs[0];
  assert.doesNotMatch(JSON.stringify(job), /amazon|https/);
  const consume = (transport: typeof fetch) => processJob(ctx.db, ctx.images, transport, job);
  await assert.rejects(consume(async () => new Response(null, { status: 503 })), /interrupted/);
  let calls = 0;
  await consume(async () => {
    calls++;
    await browser.patch(path + '/' + created.body.id, { affiliateUrl: 'https://www.amazon.in/dp/B0LIVE0001' });
    return new Response(null, { status: 404 });
  });
  await consume(async () => { calls++; return new Response(); });
  assert.equal(calls, 1);
  assert.equal((await browser.get(path)).body[0].listing.status, null);
  await processJob(ctx.db, ctx.images, fetch, { kind: 'cleanup', id: VALID_PRODUCT.imagePublicId });
  assert.deepEqual(ctx.images.destroyed, []);
  await assert.rejects(processJob(ctx.db, ctx.images, fetch, { kind: 'cleanup', id: '../bad' }));
});
