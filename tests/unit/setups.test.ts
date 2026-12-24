import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SETUP_IDEAS, findsIn, setupsWith, type PublicSetup } from '../../shared/setups';
import { setupInputSchema } from '../../shared/setupSchema';
import { openRooms } from '../../shared/rooms';
import { DEFAULT_HOME_LAYOUT, formatHomeLayout, isHomeLayout, parseHomeLayout } from '../../shared/homeLayout';
import { DEFAULT_SITE_TEXT, mergeSiteText, roomText, shelfText } from '../../shared/siteText';
import { siteTextPatchSchema } from '../../shared/siteTextSchema';
import { PRODUCT_TYPES, SHELF_KEYS, ROOM_KEYS } from '../../shared/shelves';
import type { PublicProduct } from '../../shared/types';

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const find = (n: number, productType: string) => ({ id: id(n), title: productType, description: '', category: 'Home & Living', productType }) as PublicProduct;
const setup = (room: PublicSetup['room'], ...ids: string[]): PublicSetup => ({ id: room, slug: room, title: room, line: '', story: '', room, photoUrl: null, photoAlt: '', items: ids.map(productId => ({ productId, x: null, y: null, note: '' })) });

test('a setup lists its finds in the owner’s order and drops ones that are gone', () => {
  const catalog = [find(1, 'Lamp'), find(2, 'Rug')];
  const s = setup('living', id(2), id(9), id(1));
  assert.deepEqual(findsIn(s, catalog).map(i => i.find.id), [id(2), id(1)]);
  assert.deepEqual(setupsWith([s, setup('desk', id(3))], id(1)), [s]);
});

test('setup input: points come in pairs inside the photo, and a find is used once', () => {
  const item = { productId: id(1), x: 40.126, y: 100, note: ' Hi ' };
  const ok = setupInputSchema.parse({ title: ' Desk ', items: [item] });
  assert.equal(ok.title, 'Desk');
  assert.deepEqual(ok.items, [{ productId: id(1), x: 40.13, y: 100, note: 'Hi' }]);
  for (const items of [[{ ...item, y: null }], [{ ...item, x: 101 }], [{ ...item, x: -1 }], [item, item]]) assert.equal(setupInputSchema.safeParse({ title: 'x', items }).success, false);
  assert.equal(setupInputSchema.safeParse({ title: 'x', photoUrl: 'http://example.com/a.jpg' }).success, false);
  assert.equal(setupInputSchema.safeParse({ title: 'x', room: 'attic' }).success, false);
});

test('a room opens with three finds or one setup', () => {
  const lamps = [find(1, 'Jar'), find(2, 'Mug')];
  assert.deepEqual(openRooms(lamps, []), []);
  assert.deepEqual(openRooms([...lamps, find(3, 'Dish rack')], []).map(r => r.key), ['kitchen']);
  const [hall] = openRooms(lamps, [setup('hall', id(1))]);
  assert.equal(hall!.key, 'hall');
  assert.deepEqual(hall!.board.map(f => f.id), [id(1)], 'its setup’s finds stand in for a photo');
});

test('ideas only ask for kinds of finds the shelves know', () => {
  for (const idea of SETUP_IDEAS) {
    for (const type of idea.types) assert.ok(PRODUCT_TYPES.includes(type), `${idea.title}: ${type}`);
    assert.ok(setupInputSchema.safeParse({ title: idea.title, line: idea.line, room: idea.room }).success);
  }
});

test('the home layout survives odd values and always shows the finds', () => {
  assert.equal(formatHomeLayout(parseHomeLayout('')), DEFAULT_HOME_LAYOUT);
  const custom = parseHomeLayout('journal,-setups,nonsense,journal,-finds');
  assert.deepEqual(custom.slice(0, 3), [{ key: 'journal', on: true }, { key: 'setups', on: false }, { key: 'finds', on: true }]);
  assert.equal(custom.length, parseHomeLayout('').length);
  assert.ok(isHomeLayout(DEFAULT_HOME_LAYOUT));
  assert.equal(siteTextPatchSchema.safeParse({ homeSections: 'finds,<b>' }).success, false);
  assert.ok(siteTextPatchSchema.safeParse({ homeSections: formatHomeLayout(custom) }).success);
});

test('shelves and rooms take the owner’s names', () => {
  for (const key of SHELF_KEYS) assert.ok(shelfText(DEFAULT_SITE_TEXT, key).name && shelfText(DEFAULT_SITE_TEXT, key).line, key);
  for (const key of ROOM_KEYS) assert.ok(roomText(DEFAULT_SITE_TEXT, key).name && roomText(DEFAULT_SITE_TEXT, key).line, key);
  const text = mergeSiteText({ shelfKeys: 'Clicky things', roomDesk: 'Study' });
  assert.equal(shelfText(text, 'keys').name, 'Clicky things');
  assert.equal(roomText(text, 'desk').of, 'the study');
});
