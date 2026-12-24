import { test } from 'node:test';
import assert from 'node:assert/strict';
import { paletteOf, skins } from '../../src/lib/scoutVersions';
import { SKINS, versions, QUIET_MS, idleFor, actionProgress, actionDuration, petActions, defaultPet, outfits, petName, petText, savedPet, idleCycle, savedPosition, scoutRequest } from '../../src/lib/scout';

test('Scout keeps product phrases intact and handles standalone commands', () => {
  assert.deepEqual(scoutRequest('Can you find me a mouse pad?'), { kind: 'search', query: 'mouse pad' });
  assert.deepEqual(scoutRequest('Show me mice'), { kind: 'search', query: 'mouse' });
  assert.deepEqual(scoutRequest('Logitech G304'), { kind: 'search', query: 'Logitech G304' });
  assert.equal(scoutRequest('surprise me').kind, 'surprise');
  assert.equal(scoutRequest('clear filters').kind, 'reset');
  assert.equal(scoutRequest('reset switch').kind, 'search');
  assert.equal(scoutRequest('Hi Scout!').kind, 'hello');
});

test('Scout walks twice, rests, then starts a new cycle unless paused', () => {
  assert.deepEqual([0, 9, 15, 16, 22, 34, 64].map(t => idleCycle(t * 1000, false).leg), [0, 1, 0, 2, 0, 0, 1]);
  assert.deepEqual(idleCycle(55000, false), { seconds: 0, leg: 0 });
  assert.deepEqual(idleCycle(10000, true), { seconds: 0, leg: 0 });
});

test('the pet waits until the site has been left alone, then stirs before it walks', () => {
  assert.equal(idleFor(0), null);
  assert.equal(idleFor(QUIET_MS - 1), null);
  const at = (ms: number) => idleCycle(idleFor(QUIET_MS + ms)!, false);
  assert.equal(at(0).leg, 0);
  assert.ok(actionProgress(Infinity, at(1500).seconds) > 0);
  assert.equal(at(4000).leg, 1);
});

test('stored positions stay inside the viewport and tolerate invalid storage', () => {
  assert.deepEqual(savedPosition('[0.25,0.36]'), [.25, .36]);
  assert.deepEqual(savedPosition('[-1,2]'), [0, 1]);
  for (const raw of ['broken', 'null', '[1,"2"]']) assert.deepEqual(savedPosition(raw), savedPosition(null));
});

test('pet preferences validate both fields independently', () => {
  for (const raw of [null, 'broken', 'null', '{}', '{"name":9,"outfit":"bad"}']) assert.deepEqual(savedPet(raw), defaultPet);
  for (const outfit of outfits) {
    assert.deepEqual(savedPet(JSON.stringify({ name: '  Mochi  ', outfit })), { name: 'Mochi', outfit, version: 'Normal', skin: 0 });
  }
  assert.equal(petName('   '), '');
  assert.equal(petName('a'.repeat(19)), '');
  assert.equal(petName('小  熊'), '小 熊');
  assert.deepEqual(savedPet('{"name":"Mochi","outfit":"other"}'), { name: 'Mochi', outfit: 'Original', version: 'Normal', skin: 0 });
});

test('every version has its own skins, and a saved look is checked', () => {
  for (const version of versions) {
    assert.equal(skins[version].length, SKINS);
    assert.equal(new Set(skins[version].map(s => s.name)).size, SKINS);
    for (let skin = 0; skin < SKINS; skin++) assert.deepEqual(savedPet(JSON.stringify({ name: 'Bolt', outfit: 'Wizard', version, skin })), { name: 'Bolt', outfit: 'Wizard', version, skin });
  }
  assert.notDeepEqual(paletteOf('Robot', 0), paletteOf('Robot', 1));
  for (const skin of [-1, 3, 1.5, '1', null]) assert.equal(savedPet(JSON.stringify({ name: 'Bolt', version: 'Robot', skin })).skin, 0);
  assert.equal(savedPet('{"version":"Shark"}').version, 'Normal');
});

test('pet greetings support nicknames without changing product searches', () => {
  assert.equal(petText('Hi {name}!', '$&'), 'Hi $&!');
  assert.equal(petText('I’m Scout!', 'Mochi'), 'I’m Mochi!');
  assert.equal(scoutRequest('Hi Raccoon!').kind, 'hello');
  assert.equal(scoutRequest('Hey MOCHI!', 'Mochi').kind, 'hello');
  assert.deepEqual(scoutRequest('Find me headphones', 'Headphones'), { kind: 'search', query: 'headphones' });
});

test('each outfit has a distinct action between the entrance and the first walk', () => {
  assert.equal(new Set(outfits.map(outfit => petActions[outfit])).size, outfits.length);
  assert.equal(actionProgress(actionDuration / 2), .5);
  assert.equal(actionProgress(actionDuration), 0);
  for (const seconds of [0, 3, 5, 9, 16, 23, 34]) assert.equal(actionProgress(Infinity, seconds), 0);
  assert.equal(actionProgress(Infinity, 6 + actionDuration / 2000), .5);
});
