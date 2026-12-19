import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HERO_CUES, HERO_MORPH, LETTER_BEATS } from '../../src/lib/heroCues';
import { EYE, EYE_AIM_Y, eye, gazeToward, glyph, heights, INTRO_END, INTRO_EXPRESSIONS, LETTER_RIPPLE_STEP, introEye, introFrame, introStretchHeights, offset, stops } from '../../src/lib/heroLetters';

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

test('the entrance eye starts wide on screen and lands exactly on the OO eye', () => {
  const sx = 1.4, sy = .9;
  const start = introEye({ s: 0, sx, sy, gaze: 0 });
  assert.ok(Math.abs(.72 * start.w * sx - start.h * sy) < 1e-9, 'a consistently wide eye despite the stretched wordmark');
  const end = introEye({ s: 1, sx, sy, gaze: 1 });
  assert.equal(end.w, 100);
  assert.equal(end.h, 233);
  // Same geometry as the resting eye: outline, window and pupil at the same coordinates.
  assert.equal(end.d, eye(233, 1));
  assert.ok(eye(233, 1).includes('M45.33 116H77.33') && end.d.includes('M45.33 116H77.33'), 'window shifted right, lid at 116');
  assert.ok(eye(233, 1).includes('M56.33 128') && end.d.includes('M56.33 128'), 'pupil at eye level, looking right');
});

test('a full blink hides the window and the pupil', () => {
  const open = introEye({ s: 0, sx: 1, sy: 1, gaze: 0 });
  const shut = introEye({ s: 0, sx: 1, sy: 1, gaze: 0, blink: 1 });
  assert.equal(open.d.split('M').length - 1, 3, 'outline, window and pupil');
  assert.equal(shut.d.split('M').length - 1, 1, 'outline only');
  assert.ok(shut.h < open.h * .4, 'the closed eyelid folds into a slim shape');
  const half = introEye({ s: 0, sx: 1, sy: 1, gaze: 0, blink: .5 });
  assert.equal(half.d.split('M').length - 1, 2, 'the lid has covered the pupil but not the window');
});

test('the eyes open out of darkness one after the other', () => {
  const [left, right] = introFrame(0, .34, .55).slice(4, 6);
  assert.equal(left!.opacity, 0);
  assert.equal(right!.opacity, 0);
  const halfway = introFrame(105, .34, .55);
  assert.ok(halfway[4]!.opacity > 0 && halfway[5]!.opacity === 0);
  const open = introFrame(410, .34, .55);
  assert.equal(open[4]!.opacity, 1);
  assert.equal(open[5]!.opacity, 1);
});

test('the letters arrive right then left, each with its own readable reaction', () => {
  assert.ok(INTRO_EXPRESSIONS.find(e => e.name === 'dizzy')?.sides.every(side => side.d.match(/M/g)?.length === 2));
  const order = LETTER_BEATS.map(beat => beat.index);
  assert.deepEqual(order, [6, 3, 7, 2, 8, 1, 9, 0]);
  const gaps = LETTER_BEATS.slice(1).map((beat, i) => beat.start - LETTER_BEATS[i]!.start);
  assert.ok(new Set(gaps).size > 5);
  assert.equal(new Set(LETTER_BEATS.map(beat => beat.expression)).size, 8);
  for (const [i, beat] of LETTER_BEATS.entries()) {
    const before = introFrame(beat.start - 1, .34, .55);
    const during = introFrame((beat.start + beat.hit) / 2, .34, .55);
    assert.equal(before[beat.index]!.opacity, 0);
    assert.equal(during[beat.index]!.opacity, 1);
    assert.ok(beat.index < 4 ? during[beat.index]!.x > before[beat.index]!.x : during[beat.index]!.x < before[beat.index]!.x);
    const release = LETTER_BEATS[i + 1]?.start ?? HERO_MORPH.start;
    assert.ok(release - beat.hit >= 240, 'no new entrance cuts off the reaction');
    const pose = INTRO_EXPRESSIONS.findIndex(e => e.name === beat.expression);
    const hold = introFrame(release - 15, .34, .55);
    assert.ok([4, 5].every(k => hold[k]!.expressions?.[pose]?.opacity === 1));
  }
});

test('each incoming letter touches the rail and bumps the eyes', () => {
  for (const beat of LETTER_BEATS) {
    const touch = introFrame(beat.hit, .34, .55);
    const i = beat.index;
    const gap = i < 4 ? touch[i + 1]!.x - touch[i]!.x - 100 : touch[i]!.x - touch[i - 1]!.x - touch[i - 1]!.width;
    assert.ok(Math.abs(gap - 2) < .025, 'touches the adjacent letter or eye');
    const kick = introFrame(beat.hit + 32, .34, .55);
    assert.ok(kick[i]!.y < touch[i]!.y);
    assert.notEqual(kick[4]!.x + kick[4]!.width/2, touch[4]!.x + touch[4]!.width/2);
  }
  const end = introFrame(INTRO_END, .34, .55);
  assert.equal(end[7]!.x - end[6]!.x - 100, 34, 'restore the HUB spacing');
  for (let t = 0; t <= INTRO_END; t += 9) {
    const f = introFrame(t, .34, .55);
    for (const a of [0, 1, 2, 6, 7, 8]) {
      if (f[a]!.opacity && f[a + 1]!.opacity) assert.ok(f[a + 1]!.x - f[a]!.x - f[a]!.width >= .9);
    }
  }
});

test('during the entrance the letters never overlap the eyes, and it ends at rest', () => {
  for (const [sx, sy] of [[1.07, 1.08], [1.4, .9], [.8, 1.3]] as const) {
    for (let t = 0; t <= INTRO_END; t += 10) {
      const f = introFrame(t, sx, sy);
      const leftEye = f[4]!.x, rightEyeEnd = f[5]!.x + f[5]!.width;
      assert.ok(f[3]!.x + f[3]!.width <= leftEye + 1e-6, `C clears the left eye at ${t} ms`);
      assert.ok(rightEyeEnd <= f[6]!.x + 1e-6, `N clears the right eye at ${t} ms`);
      assert.ok(leftEye + f[4]!.width <= f[5]!.x + 1e-6, `the eyes do not overlap at ${t} ms`);
    }
    const end = introFrame(INTRO_END, sx, sy);
    end.forEach((l, i) => assert.equal(l.x, offset(i), `letter ${i} at rest`));
    assert.equal(end[4]!.y, 0);
  }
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


test('the phone stretch joins the finished squeeze and settles exactly at every safe stop', () => {
  const caps = [400, 300, 233, 289, 340, 320, 398, 381, 279, 400, 355, 340];
  assert.deepEqual(introStretchHeights(INTRO_END, caps), caps.map(() => 233));
  const a = introStretchHeights(INTRO_END + 120, caps);
  const b = introStretchHeights(INTRO_END + 240, caps);
  caps.forEach((cap, i) => {
    assert.ok(233 <= a[i]! && a[i]! <= b[i]! && b[i]! <= cap);
    if (cap > 233) assert.ok(233 < a[i]! && a[i]! < b[i]! && b[i]! < cap);
  });
  assert.deepEqual(introStretchHeights(INTRO_END + HERO_CUES.phoneSettle, caps), caps);
});

test('approved Curious, Blink and Squeeze cues hand off to the exact OO', () => {
  const at = (t: number) => introFrame(t, .34, .55)[4]!;
  assert.equal(at(0).expressions?.[0]?.opacity, 0);
  assert.equal(at(315).expressions?.[0]?.opacity, 1);
  assert.ok(at(507).expressions?.[1]?.opacity === 1);
  const squeeze = INTRO_EXPRESSIONS.findIndex(p => p.name === 'squeeze');
  const dizzy = INTRO_EXPRESSIONS.findIndex(p => p.name === 'dizzy');
  assert.equal(at(5250).expressions?.[squeeze]?.opacity, 1);
  assert.equal(at(5930).expressions?.[dizzy]?.opacity, 1);
  assert.equal(at(INTRO_END).inkOpacity, 1);
  assert.ok(at(INTRO_END).expressions?.every(pose => pose.opacity === 0));
  assert.equal(at(INTRO_END).d, eye(233));
});

test('every landed letter squeezes and shifts in order after each hit, including across the eyes', () => {
  for (const [n, beat] of LETTER_BEATS.entries()) {
    const rest = introFrame(beat.hit, .34, .55);
    for (const affected of LETTER_BEATS.slice(0, n + 1)) {
      const i = affected.index;
      const wave = Math.abs(i - beat.index) * LETTER_RIPPLE_STEP;
      if (wave > 0) assert.equal(introFrame(beat.hit + wave - 1, .34, .55)[i]!.width, 100);
      const pushed = introFrame(beat.hit + wave + 35, .34, .55)[i]!;
      assert.ok(pushed.width < 94 && pushed.width >= 88);
      assert.ok(Math.abs(pushed.y - rest[i]!.y) > 4);
    }
  }
  const stable = introFrame(INTRO_END, .34, .55);
  for (const [i, pose] of stable.entries()) {
    assert.equal(pose.x, offset(i));
    assert.equal(pose.width, 100);
    assert.equal(pose.y, 0);
  }
});
