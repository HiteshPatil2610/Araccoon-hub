import { describe, it, before, after, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { createTestContext, integrationSkipReason, VALID_PRODUCT, type TestContext, type Browser } from '../support/testApp';

describe('product price: owner-only price, public band', { skip: integrationSkipReason }, () => {
  let t: TestContext;
  let owner: Browser;

  before(async () => {
    mock.method(console, 'error', () => {});
    t = await createTestContext();
    owner = (await t.setupOwner()).browser;
  });
  after(async () => { mock.restoreAll(); await t?.close(); });
  beforeEach(async () => { await t.db.query('DELETE FROM products'); });

  const create = async (patch: Record<string, unknown> = {}) => {
    const res = await owner.post('/api/admin/products', { ...VALID_PRODUCT, ...patch });
    assert.equal(res.status, 201, res.text);
    return res.body;
  };

  it('is optional, dated when set, and visitors see only its band', async () => {
    const none = await create();
    assert.deepEqual([none.priceInr, none.priceCheckedAt, none.priceBand], [null, null, null]);
    const priced = await create({ priceInr: 1_799 });
    assert.equal(priced.priceInr, 1_799);
    assert.equal(priced.priceBand, '1k-2k');
    assert.ok(priced.priceCheckedAt);
    const list = await t.browser().get('/api/products');
    const pub = list.body.find((p: { id: string }) => p.id === priced.id);
    assert.equal(pub.priceBand, '1k-2k');
    assert.equal('priceInr' in pub, false);
    assert.equal('priceCheckedAt' in pub, false);
  });

  it('keeps its date when a save resends the same figure and refreshes it for a new one', async () => {
    const priced = await create({ priceInr: 1_799 });
    await t.db.query("UPDATE products SET price_checked_at = '2026-01-01T00:00:00Z' WHERE id = $1", [priced.id]);
    const same = await owner.patch(`/api/admin/products/${priced.id}`, { title: 'Renamed', priceInr: 1_799 });
    assert.equal(same.status, 200, same.text);
    assert.equal(same.body.priceCheckedAt, '2026-01-01T00:00:00.000Z');
    const changed = await owner.patch(`/api/admin/products/${priced.id}`, { priceInr: 2_499 });
    assert.notEqual(changed.body.priceCheckedAt, '2026-01-01T00:00:00.000Z');
    assert.equal(changed.body.priceBand, '2k-5k');
    const cleared = await owner.patch(`/api/admin/products/${priced.id}`, { priceInr: null });
    assert.deepEqual([cleared.body.priceInr, cleared.body.priceCheckedAt, cleared.body.priceBand], [null, null, null]);
  });

  it('is refused when not whole rupees, and is not copied to a duplicate', async () => {
    const bad = await owner.post('/api/admin/products', { ...VALID_PRODUCT, priceInr: 99.5 });
    assert.equal(bad.status, 400, bad.text);
    assert.ok('priceInr' in bad.body.fields);
    const priced = await create({ priceInr: 1_799 });
    const copy = await owner.post(`/api/admin/products/${priced.id}/duplicate`, {});
    assert.equal(copy.status, 201, copy.text);
    assert.equal(copy.body.priceInr, null);
  });
});
