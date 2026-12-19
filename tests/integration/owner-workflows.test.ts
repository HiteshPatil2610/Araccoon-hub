import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createTestContext, integrationSkipReason, VALID_PRODUCT, type TestContext, type Browser } from '../support/testApp';

describe('owner workflow consistency', { skip: integrationSkipReason }, () => {
  let t: TestContext;
  let owner: Browser;
  before(async () => {
    t = await createTestContext();
    owner = (await t.setupOwner()).browser;
  });
  after(async () => { await t?.close(); });

  async function create() {
    const res = await owner.post('/api/admin/products', VALID_PRODUCT);
    assert.equal(res.status, 201, res.text);
    return res.body;
  }

  it('keeps a stale editor from overwriting edits or a bulk archive', async () => {
    const product = await create();
    const path = '/api/admin/products/' + product.id;
    const expectedUpdatedAt = product.updatedAt;
    const edits = await Promise.all(['First', 'Second'].map(title => owner.patch(path, { title, expectedUpdatedAt })));
    assert.deepEqual(edits.map(r => r.status).sort(), [200, 409]);
    const saved = edits.find(r => r.status === 200)!.body;
    assert.notEqual(saved.updatedAt, expectedUpdatedAt);
    assert.equal((await owner.post('/api/admin/products/bulk', { ids: [product.id], action: 'archive' })).status, 200);
    assert.equal((await owner.patch(path, { status: 'published', expectedUpdatedAt: saved.updatedAt })).status, 409);
    const current = (await owner.get('/api/admin/products')).body.find((p: { id: string }) => p.id === product.id);
    assert.equal(current.status, 'archived');
    assert.equal(current.title, saved.title);
  });

  it('stores manual conversion calendar dates in the report timezone and accepts existing timestamp clients', async () => {
    const { id: productId } = await create();
    const path = '/api/admin/analytics/conversions';
    const reportDay = '2026-06-12';
    const occurredAt = '2026-06-13T00:00:00.000Z';
    assert.equal((await owner.post(path, { productId, reportDay, occurredAt })).status, 400);
    assert.equal((await owner.post(path, { productId, reportDay: '2026-02-30' })).status, 400);
    assert.equal((await owner.post(path, { productId, reportDay })).status, 201);
    assert.equal((await owner.post(path, { productId, occurredAt })).status, 201);
    const list = await owner.get(path);
    assert.deepEqual(list.body.map((row: { occurredAt: string }) => row.occurredAt), [occurredAt, '2026-06-12T06:30:00.000Z']);
  });

  it('pins exports to the displayed reporting day even after midnight', async () => {
    const { id } = await create();
    const timestamps = ['2026-06-11T18:29:59Z', '2026-06-11T18:30:00Z', '2026-06-12T18:29:59Z', '2026-06-12T18:30:00Z'];
    for (const at of timestamps) {
      await t.db.query(`INSERT INTO clicks (product_id, product_title, category, occurred_at, device, destination_url)
        VALUES ($1, 'Desk Lamp', 'Desk', $2, 'Desktop', 'https://www.amazon.in/x')`, [id, at]);
    }
    const csv = await owner.get('/api/admin/analytics/export?days=1&through=2026-06-12');
    assert.equal(csv.status, 200);
    for (const [i, at] of timestamps.entries()) {
      assert.equal(csv.text.includes(new Date(at).toISOString()), i === 1 || i === 2);
    }
  });

  it('releases an image just once when deleting the last two copies together', async () => {
    const a = (await owner.post('/api/admin/products', { ...VALID_PRODUCT, imagePublicId: 'araccoon-hub/products/unique', imageUrl: VALID_PRODUCT.imageUrl.replace('/lamp', '/unique') })).body;
    const copy = await owner.post('/api/admin/products/' + a.id + '/duplicate');
    const deleted = await owner.post('/api/admin/products/bulk', { ids: [a.id, copy.body.id], action: 'delete' });
    assert.equal(deleted.body.affected, 2);
    assert.deepEqual(t.images.destroyed, [a.imagePublicId]);
  });
});
