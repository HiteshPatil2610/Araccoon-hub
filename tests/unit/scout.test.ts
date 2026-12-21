import { test } from 'node:test';
import assert from 'node:assert/strict';
import { idleCycle, savedPosition, scoutRequest } from '../../src/lib/scout';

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
