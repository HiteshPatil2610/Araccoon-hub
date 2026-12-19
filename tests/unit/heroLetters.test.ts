import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EYE, eye, gazeAt, glyph, heights, stops } from '../../src/lib/heroLetters';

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

// Parse the window (second subpath) and pupil (third) out of an eye path.
function parts(d: string) {
  const [, , win, pupil] = d.split('M');
  const [x0, lid] = win!.split(/[ HV]/).map(Number);
  const x1 = Number(win!.match(/H([\d.]+)/)![1]);
  const px = Number(pupil!.split(' ')[0]) + EYE.pupil, py = Number(pupil!.split(' ')[1]!.split('a')[0]);
  return { x0: x0!, x1, lid: lid!, px, py };
}

test('the OO eyes look right at rest, like the logo', () => {
  assert.equal(glyph('O', 233), eye(233, 1));
  const { x0, x1 } = parts(eye(233));
  assert.ok(Math.abs(x0 - 45.33) < .01 && Math.abs(100 - x1 - 22.67) < .01, 'walls are 4 : 2');
});

test('the socket shifts 2 : 4 toward the gaze and the pupil stays inside the window', () => {
  for (const g of [-1, -.5, 0, .5, 1]) for (const h of [233, 400, 600]) {
    const { x0, x1, lid, px, py } = parts(eye(h, g));
    assert.equal(x1 - x0, 32);
    assert.equal(lid, EYE.lid);
    assert.ok(px - EYE.pupil - x0 >= EYE.clearance - 1e-9 && x1 - (px + EYE.pupil) >= EYE.clearance - 1e-9, 'pupil clears the walls');
    assert.equal(py - EYE.pupil - lid, EYE.clearance);
  }
  assert.ok(Math.abs(parts(eye(233, -1)).x0 - 22.67) < .01);
});

test('the gaze follows the wave across the wordmark and is clamped', () => {
  assert.equal(gazeAt(.485), 0);
  assert.equal(gazeAt(0), -1);
  assert.equal(gazeAt(1), 1);
  assert.ok(gazeAt(.6) > 0 && gazeAt(.4) < 0);
});
