import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actionProgress, actionDuration, petActions, defaultPet, outfits, petName, petText, savedPet, idleCycle, savedPosition, scoutRequest } from '../../src/lib/scout';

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

test('stored positions stay inside the viewport and tolerate invalid storage', () => {
  assert.deepEqual(savedPosition('[0.25,0.36]'), [.25, .36]);
  assert.deepEqual(savedPosition('[-1,2]'), [0, 1]);
  for (const raw of ['broken', 'null', '[1,"2"]']) assert.deepEqual(savedPosition(raw), savedPosition(null));
});

test('pet preferences validate both fields independently', () => {
  for (const raw of [null, 'broken', 'null', '{}', '{"name":9,"outfit":"bad"}']) assert.deepEqual(savedPet(raw), defaultPet);
  for (const outfit of outfits) {
    assert.deepEqual(savedPet(JSON.stringify({ name: '  Mochi  ', outfit })), { name: 'Mochi', outfit });
  }
  assert.equal(petName('   '), '');
  assert.equal(petName('a'.repeat(19)), '');
  assert.equal(petName('小  熊'), '小 熊');
  assert.deepEqual(savedPet('{"name":"Mochi","outfit":"other"}'), { name: 'Mochi', outfit: 'Original' });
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
