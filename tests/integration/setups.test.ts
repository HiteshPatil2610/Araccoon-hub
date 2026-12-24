import { describe, it, before, after, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createTestContext, integrationSkipReason, VALID_PRODUCT, type TestContext, type Browser } from '../support/testApp';

describe('setups', { skip: integrationSkipReason }, () => {
  let t: TestContext;
  let owner: Browser;
  before(async () => { mock.method(console, 'error', () => {}); t = await createTestContext(); owner = (await t.setupOwner()).browser; });
  after(async () => { mock.restoreAll(); await t?.close(); });
  beforeEach(async () => { await t.db.query('DELETE FROM setups'); await t.db.query('DELETE FROM products'); });

  const product = async (patch: Record<string, unknown> = {}) => { const res = await owner.post('/api/admin/products', { ...VALID_PRODUCT, ...patch }); assert.equal(res.status, 201, res.text); return res.body; };
  const PHOTO = 'araccoon-hub/products/room';
  const uploaded = { photoUrl: VALID_PRODUCT.imageUrl.replace('lamp', 'room'), photoPublicId: PHOTO };
  const save = async (input: Record<string, unknown>) => { const res = await owner.post('/api/admin/setups', input); assert.equal(res.status, 201, res.text); return res.body; };
  const put = (id: string, body: unknown, origin?: string) => owner.request('PUT', `/api/admin/setups/${id}`, { body, ...(origin && { origin }) });

  it('only owners can manage setups, from this site', async () => {
    const visitor = t.browser();
    const id = '00000000-0000-4000-8000-000000000001';
    assert.equal((await visitor.get('/api/admin/setups')).status, 401);
    for (const [method, path] of [['POST', ''], ['POST', '/order'], ['PUT', `/${id}`], ['DELETE', `/${id}`]] as const) assert.equal((await visitor.request(method, `/api/admin/setups${path}`, { body: {} })).status, 401, method + path);
    assert.equal((await owner.request('POST', '/api/admin/setups', { body: { title: 'No' }, origin: 'https://evil.example' })).status, 403);
    assert.equal((await put(id, { title: 'x' })).status, 404);
  });

  it('keeps finds, points and order, and shows visitors only what is published', async () => {
    const lamp = await product({ title: 'Lamp' }), rug = await product({ title: 'Rug', status: 'draft' });
    const items = [{ productId: rug.id, x: null, y: null, note: '' }, { productId: lamp.id, x: 25.5, y: 60, note: 'Warm.' }];
    const made = await save({ title: 'Quiet corner', line: 'Soft light.', room: 'living', items });
    assert.equal(made.slug, 'quiet-corner');
    assert.deepEqual(made.items, items);
    const visitor = t.browser();
    assert.deepEqual((await visitor.get('/api/setups')).body, [], 'drafts stay hidden');
    assert.equal((await visitor.get('/setups/quiet-corner')).status, 404);

    const live = (await put(made.id, { title: 'Quiet corner & lamp', line: 'Soft light.', room: 'living', status: 'published', items })).body;
    assert.equal(live.slug, 'quiet-corner', 'the address survives a rename');
    const [seen] = (await visitor.get('/api/setups')).body;
    assert.deepEqual(seen.items, [items[1]], 'the draft find is left out');
    for (const key of ['status', 'photoPublicId', 'sortOrder', 'updatedAt']) assert.ok(!(key in seen), key);

    const page = await visitor.get('/setups/quiet-corner');
    assert.equal(page.status, 200);
    assert.match(page.text, /<title>Quiet corner &amp; lamp — Raccoon Hub<\/title>/);
    assert.ok((await visitor.get('/sitemap.xml')).text.includes('/setups/quiet-corner</loc>'));

    await owner.request('DELETE', `/api/admin/products/${lamp.id}`, { body: {} });
    assert.deepEqual((await visitor.get('/api/setups')).body, [], 'a setup with nothing to show is hidden');
    assert.equal((await owner.get('/api/admin/setups')).body[0].items.length, 1);
  });

  it('refuses unknown finds without losing the saved ones', async () => {
    const lamp = await product();
    const made = await save({ title: 'A', items: [{ productId: lamp.id }] });
    const res = await put(made.id, { title: 'B', items: [{ productId: '00000000-0000-4000-8000-000000000009' }] });
    assert.equal(res.status, 400);
    assert.ok(res.body.fields.items);
    const [kept] = (await owner.get('/api/admin/setups')).body;
    assert.equal(kept.title, 'A');
    assert.equal(kept.items.length, 1);
  });

  it('checks uploaded photos and cleans up ones nothing uses', async () => {
    assert.equal((await owner.post('/api/admin/setups', { title: 'x', photoUrl: 'https://evil.example/a.jpg', photoPublicId: PHOTO })).status, 400);
    assert.equal((await owner.post('/api/admin/setups', { title: 'x', photoUrl: 'http://example.com/a.jpg' })).status, 400);
    const a = await save({ title: 'A', ...uploaded }), b = await save({ title: 'B', ...uploaded });
    const before = t.images.destroyed.length;
    await put(a.id, { title: 'A' });
    assert.equal(t.images.destroyed.length, before, 'still used by the other setup');
    await owner.request('DELETE', `/api/admin/setups/${b.id}`, { body: {} });
    assert.deepEqual(t.images.destroyed.slice(before), [PHOTO]);
  });

  it('reorders setups, and gives equal titles their own addresses', async () => {
    const [a, b, c] = [await save({ title: 'Same' }), await save({ title: 'Same' }), await save({ title: '日本' })];
    assert.deepEqual([a.slug, b.slug, c.slug], ['same', 'same-2', 'setup']);
    const res = await owner.post('/api/admin/setups/order', { ids: [c.id, a.id] });
    assert.deepEqual(res.body.map((s: { id: string }) => s.id), [c.id, a.id, b.id]);
  });
});
