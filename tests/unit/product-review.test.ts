import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Product } from '../../shared/types';
import { productReview, reviewProducts } from '../../src/admin/productReview';

const now = Date.UTC(2026, 11, 20);
const item: Product = {
  id: '1', title: 'Travel edition', description: '', category: 'Tech', badge: null, pickNote: null,
  brand: 'Logitech', productType: 'Mouse', tier: 'budget', specs: [{ name: 'Connection', value: 'Bluetooth' }],
  priceInr: 800, priceBand: 'under-1k', priceCheckedAt: new Date(now).toISOString(), rating: 0, reviewCount: 0,
  status: 'published', listing: { status: 'ok', checkedAt: null }, linkHealthy: true,
  store: 'amazon.in', affiliateUrl: 'https://www.amazon.in/dp/B0TEST0001', affiliateTag: null, subId: null,
  imageFit: 'contain', imageUrl: '', imagePublicId: null, createdAt: '', updatedAt: '', sortOrder: 0, featured: false,
};
const row = (changes: Partial<Product>) => productReview({ ...item, ...changes }, now);

test('owner review distinguishes missing, invalid, stale and recently checked prices', () => {
  assert.deepEqual(row({}).issues, []);
  assert.deepEqual(row({ brand: ' ', priceInr: null }).issues, ['details', 'price']);
  for (const priceCheckedAt of [null, 'invalid', new Date(now - 31 * 86400000).toISOString()]) {
    assert.deepEqual(row({ priceCheckedAt }).issues, ['stale']);
  }
  assert.deepEqual(row({ priceCheckedAt: new Date(now - 30 * 86400000).toISOString() }).issues, []);
});

test('listing review separates blocked links, removed listings and pending checks', () => {
  for (const status of [null, 'unknown', 'gone'] as const) {
    const listing = { status, checkedAt: null };
    assert.deepEqual(row({ listing }).issues, [status === 'gone' ? 'gone' : 'unknown']);
    assert.deepEqual(row({ listing, linkHealthy: false }).issues, ['broken']);
  }
});

test('owner filter counts follow search and publication status, independently of the selected issue', () => {
  const rows = [row({ productType: null }), row({ id: '2', priceInr: null }), row({ id: '3', status: 'draft', priceInr: null })];
  const result = reviewProducts(rows, 'published', '  bluetooth  B0TEST0001 LOGITECH ', 'price');
  assert.deepEqual(result.visible.map(p => p.id), ['2']);
  assert.equal(result.counts.get('details'), 1);
  assert.equal(result.counts.get('price'), 1);
  assert.equal(reviewProducts(rows, 'all', 'wireless', '').visible.length, 0);
  assert.equal(reviewProducts(rows, 'all', '', '').visible.length, 3);
});
