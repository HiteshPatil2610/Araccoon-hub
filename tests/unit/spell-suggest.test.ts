import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applySuggestion, buildDictionary, editDistance, suggest, wordAt } from '../../src/lib/spellSuggest';
import { buildVocab, matchFinds, parseQuery } from '../../src/lib/querySearch';
import { indexCatalog } from '../../src/lib/discovery';
import type { PublicProduct } from '../../shared/types';

const find = (title: string, o: Partial<PublicProduct> = {}): PublicProduct => ({
  id: title, title, description: '', category: 'Tech & Gadgets', rating: 0, reviewCount: 0, imageFit: 'contain', imageUrl: 'https://example.test/a.jpg',
  featured: false, badge: null, pickNote: null, brand: null, productType: null, tier: null, specs: [], priceBand: null,
  store: 'amazon.in', createdAt: '2026-12-01T00:00:00Z', ...o,
});
const catalog = [
  find('Logitech M331 Silent Mouse', { brand: 'Logitech', productType: 'Mouse', priceBand: 'under-1k', description: 'Quiet clicks and an ergonomic shape.' }),
  find('Keychron K2 Mechanical Keyboard', { brand: 'Keychron', productType: 'Keyboard', priceBand: '5k-10k' }),
  find('Anker 10000 Power Bank', { brand: 'Anker', productType: 'Power bank', priceBand: '1k-2k' }),
  find('Warm House Plant Lamp', { productType: 'Desk lamp', description: 'For a cosy house.' }),
];
const vocab = buildVocab(catalog);
const dict = buildDictionary(vocab, catalog);
const texts = (word: string) => suggest(word, dict).map(s => s.text);

test('edit distance counts swapped neighbours as one slip', () => {
  assert.equal(editDistance('mosue', 'mouse'), 1);
  assert.equal(editDistance('keybord', 'keyboard'), 1);
  assert.equal(editDistance('mouse', 'mouse'), 0);
  assert.equal(editDistance('abc', 'xyz'), 3);
  assert.equal(editDistance('a', 'abcdef', 2), 3); // stops early once past the limit
});

test('a half-typed word is completed, most useful first', () => {
  assert.equal(texts('keyb')[0], 'keyboard');
  assert.equal(texts('mou')[0], 'mouse');
  assert.ok(texts('mou').includes('mouse pad'));
  assert.ok(texts('logi').includes('Logitech'));
  assert.ok(texts('pow').includes('power bank'));
});

test('a misspelt word is corrected', () => {
  assert.equal(suggest('mosue', dict)[0]?.text, 'mouse');
  assert.equal(suggest('mosue', dict)[0]?.kind, 'fix');
  assert.equal(texts('keybaord')[0], 'keyboard');
  assert.equal(texts('logitec')[0], 'Logitech');
  assert.ok(texts('kyeb').includes('keyboard'));
  assert.ok(texts('wirless').includes('wireless'));
});

test('a correct, complete word offers nothing to fix', () => {
  assert.ok(suggest('mouse', dict).every(s => s.kind === 'complete'));
  assert.deepEqual(texts('m'), []);
  assert.deepEqual(texts('zzzz'), []);
});

test('the word under the caret, never a number', () => {
  assert.deepEqual(wordAt('cheap mosue under', 10), { word: 'mosue', start: 6, end: 11 });
  assert.deepEqual(wordAt('mouse under 2k', 14), null);
  assert.deepEqual(wordAt('mouse ', 6), null);
  assert.deepEqual(wordAt('keyb', 4), { word: 'keyb', start: 0, end: 4 });
});

test('choosing a suggestion replaces only that word', () => {
  assert.deepEqual(applySuggestion('cheap mosue under 2k', { start: 6, end: 11 }, 'mouse'), { text: 'cheap mouse under 2k', caret: 12 });
  assert.deepEqual(applySuggestion('keyb', { start: 0, end: 4 }, 'keyboard'), { text: 'keyboard ', caret: 9 });
});

test('the search reads a misspelt type or brand as the real one and says so', () => {
  const q = parseQuery('mosue under 2k', vocab);
  assert.deepEqual(q.types, ['mouse']);
  assert.deepEqual(q.corrections, [{ from: 'mosue', to: 'Mouse' }]);
  assert.deepEqual(matchFinds(indexCatalog(catalog), q, vocab).rows.map(r => r.product.title), ['Logitech M331 Silent Mouse']);
  assert.deepEqual(parseQuery('logitec', vocab).corrections, [{ from: 'logitec', to: 'Logitech' }]);
  assert.deepEqual(parseQuery('keybaord', vocab).types, ['keyboard']);
});

test('real words are not "corrected" into types', () => {
  // "house" is one slip from "mouse" but appears in the catalog and starts differently.
  assert.deepEqual(parseQuery('house', vocab).types, []);
  assert.deepEqual(parseQuery('mice', vocab).corrections, []);
  assert.deepEqual(parseQuery('good', vocab).corrections, []);
  assert.deepEqual(parseQuery('mose', vocab).corrections, [{ from: 'mose', to: 'Mouse' }]);
  assert.deepEqual(parseQuery('mat', vocab).corrections, []); // too short to guess
});
