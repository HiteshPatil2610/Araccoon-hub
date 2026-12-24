import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildVocab, isStrongBrand, matchFinds, parseQuery, removeChip } from '../../src/lib/querySearch';
import { indexCatalog } from '../../src/lib/discovery';
import { scoutRequest } from '../../src/lib/scout';
import type { PublicProduct } from '../../shared/types';
import { priceBandOf } from '../../shared/priceBands';

const find = (id: string, o: Partial<PublicProduct> & { price?: number } = {}): PublicProduct => {
  const { price, ...rest } = o;
  return {
    id, title: id, description: '', category: 'Tech & Gadgets', rating: 0, reviewCount: 0, imageFit: 'contain', imageUrl: 'https://example.test/a.jpg',
    featured: false, badge: null, pickNote: null, brand: null, productType: null, tier: null, specs: [],
    priceBand: priceBandOf(price), store: 'amazon.in', createdAt: '2026-12-01T00:00:00Z', ...rest,
  };
};

const catalog = [
  find('Logitech M331 Silent Mouse', { brand: 'Logitech', productType: 'Mouse', tier: 'budget', price: 999 }),
  find('Razer DeathAdder Essential', { brand: 'Razer', productType: 'Mouse', tier: 'value', price: 1_799 }),
  find('Portronics Toad 23 Wireless Mouse', { brand: 'Portronics', productType: 'Mouse', tier: 'budget', price: 449 }),
  find('Logitech G Pro X Superlight', { brand: 'Logitech', productType: 'Mouse', tier: 'premium', price: 11_995 }),
  find('ROG Gladius III', { brand: 'ROG', productType: 'Mouse', tier: 'premium', price: 6_499 }),
  find('Unpriced Logitech Mouse', { brand: 'Logitech', productType: 'Mouse' }),
  find('Logitech MK270 Keyboard Combo', { brand: 'Logitech', productType: 'Keyboard', tier: 'budget', price: 1_499 }),
  find('Gaming Mouse Pad XL', { brand: 'Razer', productType: 'Mouse pad', price: 1_299 }),
  find('Sony WH-1000XM5 Headphones', { brand: 'Sony', productType: 'Headphones', tier: 'premium', price: 26_990, description: 'Noise cancelling wireless headphones' }),
  find('Nothing Ear (a)', { brand: 'Nothing', productType: 'Earbuds', tier: 'value', price: 5_999 }),
  find('Generic Wired Optical Mouse'),
];
const vocab = buildVocab(catalog);
const rows = indexCatalog(catalog);
const titles = (q: string) => matchFinds(rows, parseQuery(q, vocab), vocab).rows.map(r => r.product.title);

test('Scout routes product sentences to the catalog with brand, price and type intact', () => {
  for (const sentence of ['mouse under 2k but good brand', 'mouse pad', 'premium Sony headphones']) {
    const request = scoutRequest('Can you find me a ' + sentence + '?');
    assert.equal(request.kind, 'search');
    assert.ok(titles(sentence).length);
    assert.deepEqual(titles(request.query), titles(sentence));
  }
});

test('the owner\'s example: a mouse under 2k from a good brand', () => {
  const q = parseQuery('I want a mouse under 2k but good brand', vocab);
  assert.deepEqual(q.types, ['mouse']);
  assert.equal(q.priceMax, 2_000);
  assert.equal(q.knownBrand, true);
  assert.deepEqual(q.words, []);
  assert.deepEqual(q.chips.map(c => c.label), ['Under ₹2,000', 'Mouse', 'Well-known brand']);
  // Portronics is a mouse under 2k but not a strong mouse brand; the unpriced Logitech is left out and counted.
  assert.deepEqual(titles('I want a mouse under 2k but good brand'), ['Logitech M331 Silent Mouse', 'Razer DeathAdder Essential']);
  assert.equal(matchFinds(rows, q, vocab).unpriced, 1);
});

test('price phrasings', () => {
  const cases: [string, number | null, number | null][] = [
    ['mouse under 2k', null, 2_000],
    ['mouse below ₹1,500', null, 1_500],
    ['earbuds ₹1500', null, 1_500],
    ['keyboard within rs 3000', null, 3_000],
    ['mouse under 2000 rupees', null, 2_000],
    ['mouse less than 1.5k', null, 1_500],
    ['headphones between 2k and 5k', 2_000, 5_000],
    ['headphones 2k to 5k', 2_000, 5_000],
    ['mouse 1000-2000', 1_000, 2_000],
    ['mouse 1-2k', 1_000, 2_000],
    ['mouse above 5k', 5_000, null],
    ['mouse 5k+', 5_000, null],
    ['mouse 2k max', null, 2_000],
    ['mouse in 2k budget', null, 2_000],
    ['budget of 2 thousand', null, 2_000],
    ['monitor under 1 lakh', null, 100_000],
    ['speaker 1500/-', null, 1_500],
  ];
  for (const [text, min, max] of cases) {
    const q = parseQuery(text, vocab);
    assert.deepEqual([q.priceMin, q.priceMax], [min, max], text);
  }
});

test('compact operators and ranges consume the whole price phrase and preserve chip positions', () => {
  for (const [phrase, min, max] of [
    ['<2k', null, 2000], ['<= ₹2,000', null, 2000], ['≥5k', 5000, null], ['> 1000', 1000, null],
    ['from 1k to 2k', 1000, 2000], ['1000 to 2000', 1000, 2000], ['₹1000 – 2000', 1000, 2000],
    ['between 1 and 2k', 1000, 2000], ['under 2k and below 5k', null, 2000],
  ] as const) {
    const text = 'mouse ' + phrase + ' wireless';
    const q = parseQuery(text, vocab);
    assert.deepEqual([q.priceMin, q.priceMax, q.words], [min, max, ['wireless']], phrase);
    assert.equal(removeChip(text, q.chips.find(c => c.kind === 'price')!), 'mouse wireless');
  }
  assert.deepEqual(titles('mouse<2k'), titles('mouse under 2k'));
  assert.deepEqual(parseQuery('between 2 and 4 buttons', vocab).priceMax, null);
});

test('synonym types share one vocabulary and product specifications are searchable', () => {
  const products = [
    find('Travel', { productType: 'Mice', brand: 'Logitech', specs: [{ name: 'Connectivity', value: 'Bluetooth' }] }),
    find('Desk', { productType: 'Mouse', brand: 'Logitech' }),
  ];
  const v = buildVocab(products);
  const search = (text: string) => matchFinds(indexCatalog(products), parseQuery(text, v), v).rows.map(r => r.product.id);
  assert.deepEqual(search('mice'), ['Travel', 'Desk']);
  assert.deepEqual(search('bluetooth mouse good brand'), ['Travel']);
  assert.deepEqual(search('connectivity'), ['Travel']);
});

test('numbers that are not prices stay words', () => {
  for (const text of ['4k monitor', 'monitor in 4k', '75% keyboard', 'mouse with 6 buttons', 'usb 3.0 hub']) {
    const q = parseQuery(text, vocab);
    assert.equal(q.priceMax, null, text);
    assert.equal(q.priceMin, null, text);
  }
});

test('product types: synonyms, plurals and the longest phrase', () => {
  assert.deepEqual(parseQuery('mice', vocab).types, ['mouse']);
  assert.deepEqual(parseQuery('gaming mouse pad', vocab).types, ['mousepad']);
  assert.deepEqual(parseQuery('mousepad', vocab).types, ['mousepad']);
  assert.deepEqual(parseQuery('earphones', vocab).types, ['earbuds']);
  assert.deepEqual(parseQuery('mouse and keyboard', vocab).types, ['mouse', 'keyboard']);
  assert.deepEqual(titles('mouse pad'), ['Gaming Mouse Pad XL']);
});

test('legacy mice and mouse pads match their own types without owner metadata', () => {
  const products = [
    find('HyperX Pulsefire Mat Gaming Mouse Pad - Medium'),
    find('Logitech G304 Lightspeed', { description: 'Sensor: HERO optical sensor\nSensitivity: 12,000 DPI\nTracking speed: 400 IPS' }),
    find('Camera', { description: 'Optical sensor' }),
    find('Typed pad', { productType: 'Mouse pad', description: 'Sensor: optical, 800 DPI, report rate: 1 ms' }),
  ];
  const local = buildVocab(products);
  const ids = (q: string) => matchFinds(indexCatalog(products), parseQuery(q, local), local).rows.map(row => row.product.id);
  assert.deepEqual(ids('mouse'), ['Logitech G304 Lightspeed']);
  assert.deepEqual(ids('mice'), ids('mouse'));
  assert.deepEqual(ids('mouse pad'), ['HyperX Pulsefire Mat Gaming Mouse Pad - Medium', 'Typed pad']);
});

test('a find without a product type can match on its title', () => {
  assert.ok(titles('mouse').includes('Generic Wired Optical Mouse'));
});

test('named brands, aliases and everyday words', () => {
  assert.deepEqual(titles('logitech keyboard'), ['Logitech MK270 Keyboard Combo']);
  assert.deepEqual(titles('rog mouse'), ['ROG Gladius III']);
  assert.deepEqual(parseQuery('Nothing earbuds', vocab).brands.length > 0, true);
  // "nothing" in lower case is a word, not the brand.
  assert.deepEqual(parseQuery('nothing fancy, just a mouse', vocab).brands, []);
});

test('"good brand" depends on the product type', () => {
  const portronics = catalog.find(p => p.brand === 'Portronics')!;
  const sony = catalog.find(p => p.brand === 'Sony')!;
  assert.equal(isStrongBrand(portronics, vocab), false);
  assert.equal(isStrongBrand(sony, vocab), true);
  for (const phrase of ['good brand', 'well known brand', 'branded', 'reputed company', 'top brands']) {
    assert.equal(parseQuery(`mouse ${phrase}`, vocab).knownBrand, true, phrase);
  }
});

test('tier words rank finds without removing any', () => {
  const q = parseQuery('cheap mouse', vocab);
  assert.equal(q.tier, 'budget');
  const list = titles('cheap mouse');
  assert.equal(list.length, titles('mouse').length);
  assert.ok(['Logitech M331 Silent Mouse', 'Portronics Toad 23 Wireless Mouse'].includes(list[0]!));
  // "budget" before an amount is a price limit, not a tier.
  const b = parseQuery('budget 2k mouse', vocab);
  assert.equal(b.priceMax, 2_000);
  assert.equal(b.tier, null);
});

test('a price limit never promises a find from a band that only partly fits', () => {
  // ₹1,799 sits in the ₹1,000–2,000 band, which is not entirely under ₹1,500.
  assert.deepEqual(titles('mouse under 1500'), ['Logitech M331 Silent Mouse', 'Portronics Toad 23 Wireless Mouse']);
});

test('leftover words must all appear, and plain searches still work', () => {
  assert.deepEqual(titles('wireless headphones'), ['Sony WH-1000XM5 Headphones']);
  assert.deepEqual(titles('noise cancelling'), ['Sony WH-1000XM5 Headphones']);
  assert.deepEqual(titles('silent logitech'), ['Logitech M331 Silent Mouse']);
  assert.deepEqual(titles('zzzz'), []);
  assert.deepEqual(parseQuery('', vocab).chips, []);
});

test('removing a chip removes its words from the query', () => {
  const text = 'I want a mouse under 2k but good brand';
  const q = parseQuery(text, vocab);
  const chip = (label: string) => q.chips.find(c => c.label === label)!;
  assert.equal(removeChip(text, chip('Under ₹2,000')), 'I want a mouse but good brand');
  assert.equal(removeChip(text, chip('Well-known brand')), 'I want a mouse under 2k');
  assert.equal(removeChip(text, chip('Mouse')), 'I want a under 2k but good brand');
});

test('long input is cut before parsing', () => {
  const q = parseQuery('mouse '.repeat(200), vocab);
  assert.deepEqual(q.types, ['mouse']);
});
