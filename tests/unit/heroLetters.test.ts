import { test } from 'node:test';
import assert from 'node:assert/strict';
import { heights, stops } from '../../src/lib/heroLetters';

test('stacked hero end letters share a maximum but move independently', () => {
  const edge = new Float32Array(1050).fill(950);
  edge.fill(480, 102, 202);
  edge.fill(500, 848, 948);
  const limits = stops(edge, 0, 1, 1, 950, true);
  assert.equal(limits[0], limits[9]);
  assert.ok(limits[0]! <= 555);
  assert.equal(heights(.05, 950, limits)[0], heights(.95, 950, limits)[9]);
  assert.equal(heights(.05, 950, limits)[9], 233);
  assert.equal(stops(edge, 0, 1, 1, 950, false)[0], 950);
});

test('an asymmetric mascot limits both ends to the shorter safe height', () => {
  const edge = new Float32Array(1050).fill(550);
  edge.fill(405, 950);
  const limits = stops(edge, 0, 1, 1, 550, true);
  assert.equal(heights(.05, 550, limits)[0], 405);
  assert.equal(heights(.95, 550, limits)[9], 405);
});

test('the two legs of N can clear the ear at different heights', () => {
  const edge = new Float32Array(1050).fill(600);
  edge.fill(310, 612, 642);
  const limits = stops(edge, 0, 1, 1, 600, false);
  const wave = heights(.65, 600, limits);
  assert.equal(wave[6], 310);
  assert.equal(wave[10], 600);
});
