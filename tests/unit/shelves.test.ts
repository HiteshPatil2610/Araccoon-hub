import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCT_TYPES, SHELVES, factsOf, placeOfType, roomsOf, shelfOf, sizeOf, tagsOf, typeOf, typePlural } from '../../shared/shelves';
import { SETUPS } from '../../shared/setups';
import { displayProduct } from '../../src/lib/discovery';
import type { PublicProduct } from '../../shared/types';

const find = (title: string, o: Partial<PublicProduct> = {}): PublicProduct => ({
  id: title, title, description: '', category: 'Tech & Gadgets', rating: 0, reviewCount: 0, imageUrl: 'https://example.test/a.jpg', featured: false,
  badge: null, pickNote: null, brand: null, productType: null, tier: null, specs: [], priceBand: null, store: 'amazon.in', createdAt: '2026-12-01T00:00:00Z', ...o,
});

test('finds saved before product types existed still land on the right shelf', () => {
  const cases: [PublicProduct, string, string][] = [
    [find('HyperX Pulsefire Mat Gaming Mouse Pad - Medium'), 'Mouse pad', 'keys'],
    [find('Logitech G304 Lightspeed', { description: 'Sensor: HERO optical sensor\nSensitivity: 12,000 DPI\nTracking speed: 400 IPS' }), 'Mouse', 'keys'],
    [find('Lenovo Legion R27qe Gen 2', { description: 'Display: 27-inch QHD IPS\nRefresh rate: 200Hz' }), 'Monitor', 'screens'],
    [find('ASUS Prime RTX 5080 EVO 16GB GDDR7 Graphics Card'), 'Graphics card', 'screens'],
    [find('Apple iPad 11″: A16 chip'), 'Tablet', 'screens'],
    [find('Cement Grey Peel and Stick Wallpaper for Bathroom Kitchen Cabinets'), 'Wallpaper', 'decor'],
    [find('Gas Spring Monitor Arm with Clamp'), 'Monitor arm', 'tidy'],
    [find('Keyboard Cleaning Putty'), 'Cleaning kit', 'tidy'],
    [find('Arc Floor Lamp'), 'Floor lamp', 'light'],
    [find('Bamboo Cutting Board'), 'Chopping board', 'kitchen'],
  ];
  for (const [p, type, shelf] of cases) { assert.equal(typeOf(p), type, p.title); assert.equal(shelfOf(p), shelf, p.title); }
});

test('the owner\'s product type wins over the title, by any of its names', () => {
  assert.equal(typeOf(find('Mouse shaped night thing', { productType: 'desk LAMP' })), 'Lamp');
  assert.equal(typeOf(find('Anything', { productType: 'Mice' })), 'Mouse');
  assert.equal(typeOf(find('Anything', { productType: 'Lava rock' })), 'Lava rock');
  assert.equal(shelfOf(find('Anything', { productType: 'Lava rock' })), 'odds');
  assert.equal(shelfOf(find('Optical sensor camera')), 'odds');
  assert.equal(typePlural('Mouse'), 'Mice');
  assert.equal(typePlural('Lava rock'), 'Lava rock');
});

test('a find with no known type falls back to rooms from its category', () => {
  assert.deepEqual(roomsOf(find('Thing', { category: 'Home & Living' })), ['living']);
  assert.deepEqual(roomsOf(find('Thing')), ['desk']);
  assert.deepEqual(roomsOf(find('Thing', { category: 'Quirky Finds' })), []);
  assert.deepEqual(roomsOf(find('Shoe Rack')), ['hall']);
});

test('every type and every place in a setup is known to the shelves', () => {
  for (const type of PRODUCT_TYPES) assert.ok(SHELVES[placeOfType(type)!.shelf], type);
  for (const s of SETUPS) for (const slot of s.slots) for (const type of slot.types) assert.ok(PRODUCT_TYPES.includes(type), `${s.id}: ${type}`);
  assert.equal(placeOfType('Lava rock'), null);
});

test('tags come only from what a find says about itself', () => {
  assert.deepEqual(tagsOf(find('Wireless Gaming Mouse')), ['Gaming', 'Wireless']);
  assert.deepEqual(tagsOf(find('Mouse', { specs: [{ name: 'Connection', value: '2.4 GHz, Bluetooth' }] })), ['Wireless']);
  assert.deepEqual(tagsOf(find('Mouse', { specs: [{ name: 'Connection', value: 'USB-A cable, not wireless' }] })), []);
  assert.deepEqual(tagsOf(find('Mirror', { description: 'Self adhesive, folds flat' })), ['Compact', 'No drilling']);
  assert.deepEqual(tagsOf(find('Wired mouse', { description: 'Works beside a wireless charger' })), []);
});

test('facts use the owner\'s specs, else short labelled lines of the description', () => {
  const described = find('Mat', { description: 'Brand: HyperX\nMaterial: Rubber\nFeature 1: Stitched\nA sentence.\nCare: ' + 'x'.repeat(80) });
  assert.deepEqual(factsOf(described), [{ name: 'Material', value: 'Rubber' }]);
  assert.deepEqual(factsOf({ ...described, specs: [{ name: 'Size', value: 'M' }] }), [{ name: 'Size', value: 'M' }]);
});

test('sizes are read only when they are plain', () => {
  const sized = (type: string, ...specs: [string, string][]) => sizeOf(find('Thing', { productType: type, specs: specs.map(([name, value]) => ({ name, value })) }));
  assert.deepEqual(sized('Rug', ['Size', '160 x 230 cm']), { width: 160, height: 230, flat: true });
  assert.deepEqual(sized('Lamp', ['Width', '24 cm'], ['Height', '280 mm']), { width: 24, height: 28, flat: false });
  assert.equal(sized('Lamp', ['Height', '28 cm']), null, 'one number is not a size');
  assert.equal(sized('Basket', ['Dimensions', '10 x 20 x 30 cm']), null, 'three numbers have no known order');
  assert.equal(sized('Mouse pad', ['Size', 'Medium']), null);
  assert.equal(sized('Rug', ['Size', '9999 x 1 cm']), null);
});

test('display copy keeps the type the original title gave away', () => {
  const shown = displayProduct(find('Dell P2424 24 inch IPS Monitor, 100 Hz'));
  assert.equal(shown.productType, 'Monitor');
});
