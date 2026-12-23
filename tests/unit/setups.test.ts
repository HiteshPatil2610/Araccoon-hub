import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SETUPS, fillSetup, readyRooms, readySetups, setupById, setupsWith } from '../../shared/setups';
import { parseChoices } from '../../src/lib/setupChoices';
import { closeUp, drawingOfType, scene, sceneItem } from '../../src/lib/roomArt';
import type { Tier } from '../../shared/productFacts';

const find = (id: string, productType: string, tier: Tier | null = null) => ({ id, title: id, description: '', productType, tier });

test('a room is shown only once three of its places have a real find', () => {
  assert.deepEqual(readySetups([]), []);
  assert.deepEqual(readySetups([find('a', 'Monitor'), find('b', 'Mouse')]).map(s => s.id), []);
  const ready = readySetups([find('a', 'Monitor'), find('b', 'Mouse'), find('c', 'Headphones')]);
  assert.deepEqual(ready.map(s => s.id), ['clean', 'heist', 'arcade']);
  assert.deepEqual(readyRooms(ready), ['desk']);
  assert.deepEqual(setupsWith(ready, find('x', 'Rug')), []);
});

test('places fill from the catalog, prefer the setup\'s tier and respect a visitor\'s swap', () => {
  const finds = [find('cheap', 'Mouse', 'budget'), find('mid', 'Mouse', 'value'), find('best', 'Mouse', 'premium')];
  const mouse = (id: string, chosen = {}) => fillSetup(setupById(id)!, finds, chosen).find(p => p.slot.key === 'mouse')!;
  assert.equal(mouse('heist').find!.id, 'best');
  assert.equal(mouse('clean').find!.id, 'mid');
  assert.equal(mouse('clean', { mouse: 'cheap' }).find!.id, 'cheap');
  assert.equal(mouse('clean', { mouse: 'gone' }).find!.id, 'mid', 'a find that was unpublished falls back');
  assert.deepEqual(mouse('clean').options.map(f => f.id), ['cheap', 'mid', 'best']);
  assert.equal(fillSetup(setupById('clean')!, finds).find(p => p.slot.key === 'plant')!.find, null);
});

test('stored swaps drop damaged and unknown entries', () => {
  assert.deepEqual(parseChoices('{'), {});
  assert.deepEqual(parseChoices('[1]'), {});
  assert.deepEqual(parseChoices(JSON.stringify({ clean: { mouse: 'a', nowhere: 'b', keys: 4 }, castle: { mouse: 'a' }, den: null })), { clean: { mouse: 'a' } });
});

test('every setup draws, with each place once and no catalog text in the markup', () => {
  for (const s of SETUPS) {
    assert.equal(new Set(s.slots.map(x => x.key)).size, s.slots.length, s.id);
    const layers = scene(s, 'id1');
    assert.equal(layers.behind.length + layers.front.length, s.slots.length);
    for (const slot of s.slots) {
      const svg = sceneItem(s, slot, { ...find('<script>', slot.types[0]!), title: '<script>alert(1)</script>' });
      assert.ok(svg.startsWith('<') && !svg.includes('script') && !svg.includes('undefined'), `${s.id} ${slot.key}`);
      const [x = 0, y = 0, w = 0, h = 0] = closeUp(slot).split(' ').map(Number);
      assert.ok(x >= 0 && y >= 0 && x + w <= 1601 && y + h <= 901, `${s.id} ${slot.key} stays inside the scene`);
    }
  }
  assert.equal(drawingOfType('Lava rock'), 'bandit');
});
