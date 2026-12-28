import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardSummary, cardTitle, shelves } from '../../src/lib/discovery';
import { comparisonCandidates } from '../../src/lib/compare';

test('legacy imports can be browsed without modifying owner categories', () => {
  const legacy = { title: 'Concrete wallpaper', category: 'Tech & Gadgets', productType: null };
  assert.deepEqual(shelves(legacy), ['Home']);
  assert.deepEqual(shelves({ ...legacy, title: 'Wireless mouse' }), ['Tech', 'Desk']);
  assert.deepEqual(shelves({ ...legacy, category: 'Desk & Office' }), ['Desk']);
  assert.deepEqual(shelves({ ...legacy, category: 'Quirky Finds' }), ['Fun']);
  assert.equal(legacy.category, 'Tech & Gadgets');
});

test('short display copy leaves the full product title intact', () => {
  assert.equal(cardTitle('Logitech G304 - Wireless Gaming Mouse'), 'Logitech G304');
  assert.equal(cardTitle('Monitor, 120 Hz, black'), 'Monitor');
  assert.equal(cardTitle('USB-C hub'), 'USB-C hub');
});

test('mouse summaries prioritize verified connection and weight without reordering saved specs', () => {
  const specs = [{ name: 'Buttons', value: '6' }, { name: 'weight', value: '80 g' }, { name: 'Connection', value: 'Wireless' }];
  assert.equal(cardSummary({ productType: 'Mouse', specs, description: '' }), 'Wireless · 80 g');
  assert.equal(specs[0]!.name, 'Buttons');
  assert.equal(cardSummary({ productType: 'Mouse', specs: specs.slice(0, 1), description: '' }), 'Buttons 6');
});

test('comparison needs two matching products with specs', () => {
  const mouse = { category: 'Tech', productType: 'Mouse', specs: [{ name: 'Weight', value: '75g' }] };
  const other = { ...mouse, productType: 'mouse' };
  assert.deepEqual(comparisonCandidates([mouse, { ...mouse, specs: [] }]), []);
  assert.deepEqual(comparisonCandidates([mouse, { ...mouse, productType: 'Monitor' }, other]), [mouse, other]);
});
