import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EYE, EYE_AIM_Y, eye, gazeToward, glyph, heights, offset, stops } from '../../src/lib/heroLetters';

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

// Window (second subpath) and pupil (third) of an eye path, with the window's bottom-arc centre.
function windowOf(d: string) {
  const [, , win, pupil] = d.split('M');
  const [x0, lid] = win!.split(/[ H]/).map(Number);
  const arc = Number(win!.match(/V([\d.]+)a/)![1]);
  const [px0, py] = pupil!.split('a')[0]!.split(' ').map(Number);
  return { x0: x0!, lid: lid!, arc, px: px0! + EYE.pupil, py: py! };
}

test('looking down shifts the socket 2 : 4 down, lowers the lid and drops the pupil', () => {
  const level = windowOf(eye(233, 1, 0)), down = windowOf(eye(233, 1, 1)), up = windowOf(eye(233, 1, -1));
  assert.ok(Math.abs(down.arc - (183 + EYE.shift)) < .01, 'bottom wall 22.67 looking down');
  assert.ok(Math.abs(up.arc - (183 - EYE.shift)) < .01, 'bottom wall 45.33 looking up');
  assert.ok(down.lid > level.lid && up.lid < level.lid, 'the lid follows the gaze');
  assert.ok(down.py > level.py + 40, 'the pupil drops to the bottom of the window');
  assert.equal(up.py - EYE.pupil - up.lid, EYE.clearance, 'looking up the pupil stays at eye level under the lid');
});

test('the pupil stays inside the window for every gaze direction and stretch', () => {
  for (const h of [233, 420]) for (const gx of [-1, -.4, 0, .6, 1]) for (const gy of [-1, -.5, 0, .5, 1]) {
    const { x0, lid, arc, px, py } = windowOf(eye(h, gx, gy));
    const mid = x0 + 16, reach = 16 - EYE.pupil - EYE.clearance;
    assert.ok(py - EYE.pupil >= lid + EYE.clearance - .02, `under the lid (${gx}, ${gy}, h ${h})`);
    assert.ok(px - EYE.pupil >= x0 + EYE.clearance - .02 && px + EYE.pupil <= x0 + 32 - EYE.clearance + .02, `between the walls (${gx}, ${gy})`);
    if (py > arc) assert.ok(Math.hypot(px - mid, py - arc) <= reach + .02, `inside the bottom curve (${gx}, ${gy})`);
  }
});

test('each eye aims at the pointer itself, on any screen shape', () => {
  for (const [sx, sy] of [[1.07, 1.08], [1.05, 2.4], [.6, .5]] as const) {
    // Level with the eyes and far to the right: straight right, no vertical gaze (the reported bug).
    const right = gazeToward(5, 1000, EYE_AIM_Y, sx, sy);
    assert.equal(right.gx, 1);
    assert.equal(right.gy, 0);
    // Far below: straight down.
    const below = gazeToward(4, offset(4) + 50, 900, sx, sy);
    assert.equal(below.gy, 1);
    assert.ok(Math.abs(below.gx) < 1e-9);
    // Between the eyes, a little below: they converge on it.
    const mid = (offset(4) + offset(5)) / 2 + 50;
    assert.ok(gazeToward(4, mid, EYE_AIM_Y + 60, sx, sy).gx > 0 && gazeToward(5, mid, EYE_AIM_Y + 60, sx, sy).gx < 0);
    // Right on top of an eye: barely moves.
    const on = gazeToward(4, offset(4) + 55, EYE_AIM_Y + 4, sx, sy);
    assert.ok(Math.hypot(on.gx, on.gy) < .1);
  }
});

test('level gaze draws the resting eye', () => {
  assert.equal(eye(233, 1, 0), eye(233, 1));
});

test('a stretched eye looking down keeps the pupil near eye level', () => {
  const tall = windowOf(eye(520, 0, 1)), rest = windowOf(eye(233, 0, 1));
  assert.ok(tall.py - tall.lid <= EYE.drop + EYE.pupil + EYE.clearance + .01);
  assert.ok(Math.abs(tall.py - rest.py) < 15, 'about the same drop as at rest height');
});


