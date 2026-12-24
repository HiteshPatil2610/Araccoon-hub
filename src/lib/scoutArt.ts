import { defaultPet, type PetLook } from './scout';
import { drawPart, paletteOf, type Ink, type Part } from './scoutVersions';
import { drawAction, fabrics, wear } from './scoutOutfits';

interface ScoutFrame {
  action?: number;
  t: number;
  seconds: number;
  gazeX: number;
  gazeY: number;
  route: { dx: number; slope: number } | null;
  stride: number;
  helloAt: number;
  landing: number;
  drag: { start: number; pull: number; time: number } | null;
  still: boolean;
  until: number;
}

// All artwork uses a 64 × 64 pixel grid. Keep coordinates integral at every scale.
export function drawScout(ctx: CanvasRenderingContext2D, frame: ScoutFrame, { outfit, version, skin }: PetLook = defaultPet) {
  const colors = paletteOf(version, skin);
  const floats = version === 'Ghost';
  const { t, seconds, gazeX, gazeY, route, stride, helloAt, landing, drag, still, until } = frame;
  const fabric = outfit === 'Original' ? null : fabrics[outfit];
  const held = drag !== null, waving = t - helloAt < 2650;
  const lag = held && !still ? Math.round(drag.pull * Math.exp(-(t - drag.time) / 170)) : 0;
  const squash = still ? 0 : Math.round(3 * Math.max(0, 1 - (t - landing) / 250));
  const walking = !!route;
  const ramp = (a: number, b: number) => Math.min(1, Math.max(0, (seconds - a) / (b - a)));
  const sit = still ? +(seconds >= 23) : ramp(23, 23.55), nap = still ? +(seconds >= 34) : ramp(34, 34.9);
  const action = still || held || waving || walking ? 0 : frame.action ?? 0;
  const curious = !action && seconds >= 6;
  const asleep = nap > 0.5 || (outfit === 'Sleepy' && action > 0 && action < .8);
  const phase = Math.floor(seconds / 1.45) % 6;
  let [look, lookY]: readonly [number, number] = curious ? ([[1, -1], [0, -1], [-1, 0], [-1, 1], [0, 0], [1, 0]] as const)[phase]! : [gazeX, gazeY];
  const up = held ? 2 : still ? 0 : Math.floor(t / (asleep ? 1250 : 730)) % 2;
  if (waving || action) {
    look = 0;
    lookY = 0;
  }
  const nod = outfit === 'Gamer' ? Math.round(3 * Math.sin(action * Math.PI * 4) ** 2)
    : outfit === 'Streetwear' ? Math.round(3 * Math.sin(action * Math.PI) ** 2) : 0;
  const offset = nod + squash + Math.round(sit * 6 + nap * 8) - up;
  const turn = curious && !asleep ? look : 0;
  ctx.clearRect(0, 0, 64, 64);
  ctx.save();
  if (walking && route.dx < 0) {
    ctx.translate(64, 0);
    ctx.scale(-1, 1);
  }
  function rect(x: number, y: number, w: number, h: number, c: Ink) {
    ctx.fillStyle = colors[c];
    ctx.fillRect(x, y, w, h);
  }
  // Fill scanlines directly so diagonal edges never antialias.
  function poly(c: Ink, ...v: number[]) {
    polygon(colors[c], ...v);
  }
  function polygon(color: string, ...v: number[]) {
    for (let y = 0; y < 64; y++) {
      let xs = [];
      for (let i = 0, j = v.length - 2; i < v.length; j = i, i += 2) {
        let a = v[i + 1]!, b = v[j + 1]!;
        if ((a > y + 0.5) !== (b > y + 0.5)) xs.push(Math.round(v[i]! + (v[j]! - v[i]!) * (y + 0.5 - a) / (b - a)));
      }
      xs.sort((a, b) => a - b);
      ctx.fillStyle = color;
      for (let i = 0; i < xs.length; i += 2) ctx.fillRect(xs[i]!, y, xs[i + 1]! - xs[i]!, 1);
    }
  }
  function pair(fn: () => void) {
    fn();
    ctx.save();
    ctx.translate(72, 0);
    ctx.scale(-1, 1);
    fn();
    ctx.restore();
  }
  const part = (name: Part) => drawPart(version, name, { rect, poly, pair }, !still && t % 1600 < 800);
  /** A ghost is see-through as a whole, so no layer shows through another. */
  function fade() {
    if (!floats) return;
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = '#000000cc';
    ctx.fillRect(-64, -64, 192, 192);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (route) {
    // The planted foot travels back exactly as far as the body advances.
    const foot = function(p: number, near: boolean) {
      const swing = p >= 0.5, u = swing ? (p - 0.5) * 2 : p * 2;
      const d = swing ? 14 * u - 7 : 7 - 14 * u;
      const lift = swing ? Math.sin(u * Math.PI) : 0;
      const x = 34 + Math.round(d), y = 59 + Math.round(d * slope - 5 * lift);
      const knee = 34 + Math.round(d * 0.43 + 4 * lift);
      poly('k', 29, 49, 39, 49, knee + 4, y - 4, x + 4, y, x - 4, y, knee - 4, y - 4);
      poly(near ? 'g' : 'd', 31, 50, 37, 50, knee + 2, y - 4, x + 2, y, x - 2, y, knee - 2, y - 4);
      poly('k', x - 4, y - 3, x + 3, y - 3, x + 7, y, x + 7, y + 2, x - 4, y + 2);
      rect(x - 2, y - 2, 5, 3, near ? 'a' : 'g');
      rect(x + 3, y, 2, 1, near ? 'm' : 'a');
    }, arm = function(dir: number) {
      const x = 34 + Math.round(dir * 9 * Math.cos(phase2 * Math.PI * 2)), y = 50 + Math.round(3 * Math.abs(Math.sin(phase2 * Math.PI * 2)));
      poly('k', 29, 39, 38, 39, x + 5, y - 2, x + 3, y + 2, x - 3, y + 2, x - 5, y - 2);
      polygon(fabric?.[0] ?? colors.g, 31, 40, 36, 40, x + 3, y - 3, x - 3, y - 3);
      rect(x - 3, y - 4, 6, 2, 'r');
      rect(x - 2, y - 1, 4, 2, 'a');
    };
    const phase2 = stride % 28 / 28;
    const bounce = Math.round(2 * Math.sin(phase2 * Math.PI * 2) ** 2);
    const slope = route.slope;
    if (floats) part('side hem');
    else { foot((phase2 + 0.5) % 1, false); foot(phase2, true); }
    ctx.translate(0, -bounce);
    const wag = Math.round(3 * Math.sin(phase2 * Math.PI * 2));
    ctx.save();
    ctx.translate(0, wag);
    poly('k', 2, 35, 6, 30, 12, 30, 18, 34, 23, 43, 31, 46, 29, 55, 19, 55, 9, 51, 3, 44);
    poly('g', 4, 36, 7, 32, 12, 32, 17, 36, 22, 45, 29, 48, 27, 53, 19, 53, 10, 49, 5, 43);
    poly('f', 4, 36, 7, 32, 12, 32, 15, 34, 9, 36, 5, 41);
    poly('m', 6, 45, 12, 40, 18, 38, 20, 42, 14, 44, 10, 49);
    poly('f', 6, 45, 12, 40, 18, 38, 19, 40, 13, 42, 8, 46);
    poly('m', 15, 51, 19, 46, 23, 45, 26, 47, 21, 53);
    part('side tail');
    ctx.restore();
    arm(1);
    poly('k', 24, 35, 42, 35, 46, 49, 44, 55, 24, 55, 22, 51);
    polygon(fabric?.[0] ?? colors.d, 26, 36, 40, 36, 44, 49, 42, 53, 25, 53);
    polygon(fabric?.[1] ?? colors.g, 25, 37, 32, 40, 26, 50, 24, 50);
    rect(41, 41, 2, 9, 'r');
    rect(41, 49, 2, 1, 'm');
    arm(-1);
    poly('k', 17, 25, 21, 14, 31, 9, 41, 8, 49, 5, 53, 7, 53, 16, 57, 23, 57, 27, 63, 29, 61, 34, 53, 39, 39, 41, 26, 39, 18, 34);
    poly('a', 41, 10, 49, 7, 51, 8, 51, 15);
    poly('g', 19, 25, 22, 16, 30, 11, 42, 10, 51, 16, 55, 24, 55, 31, 43, 39, 26, 37, 20, 32);
    poly('a', 20, 25, 23, 16, 31, 11, 40, 10, 44, 12, 31, 14, 25, 18);
    poly('r', 27, 33, 30, 22, 40, 12, 45, 12, 50, 16, 40, 18, 32, 29, 36, 37, 30, 35);
    poly('m', 32, 28, 39, 18, 46, 14, 52, 18, 55, 25, 56, 29, 58, 34, 52, 37, 40, 39, 33, 35);
    poly('c', 34, 31, 45, 29, 56, 28, 60, 31, 56, 35, 49, 38, 40, 37);
    poly('k', 34, 27, 41, 21, 44, 16, 50, 15, 54, 20, 56, 29, 51, 33, 46, 33, 38, 30, 41, 29);
    poly('k', 52, 34, 57, 33, 54, 35);
    rect(57, 29, 5, 3, 'k');
    rect(58, 29, 2, 1, 'a');
    poly('k', 24, 17, 23, 6, 26, 3, 32, 3, 40, 12, 36, 19, 30, 20);
    poly('f', 26, 15, 25, 7, 27, 5, 31, 5, 38, 13, 34, 17);
    poly('a', 27, 15, 27, 7, 31, 7, 36, 13, 32, 17);
    poly('d', 28, 16, 28, 9, 30, 9, 35, 14, 32, 17);
    part('side ears');
    part('side face');
    if (t % 4100 < 135) rect(46, 25, 6, 1, 'w');
    else {
      rect(48, 17, 2, 15, 'w');
      rect(47, 18, 4, 13, 'w');
      rect(46, 19, 6, 11, 'w');
      rect(48, 24, 3, 5, 'k');
      rect(49, 29, 1, 1, 'k');
      rect(50, 24, 1, 2, 'w');
    }
    poly('k', 28, 37, 34, 35, 43, 39, 42, 44, 34, 46, 28, 43);
    rect(38, 40, 5, 2, 'r');
    rect(30, 37, 8, 7, 'r');
    rect(31, 38, 6, 5, 'k');
    rect(32, 39, 4, 3, 'a');
    rect(33, 40, 3, 2, 'g');
    if (outfit !== 'Original') wear(ctx, outfit, 'profile', t, polygon);
    fade();
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(Math.round(nap * 7), Math.round(sit * 3 + nap * 6) - up);
  poly('k', 2, 38, 6, 33, 14, 34, 20, 40, 24, 48, 33, 54, 26, 59, 15, 57, 6, 50, 2, 45);
  poly('g', 4, 39, 7, 35, 13, 36, 18, 41, 23, 50, 28, 55, 23, 57, 16, 55, 8, 49, 4, 44);
  poly('f', 4, 39, 7, 35, 13, 36, 15, 38, 9, 39, 4, 44);
  poly('m', 7, 48, 12, 43, 18, 41, 20, 45, 14, 47, 11, 51);
  poly('f', 7, 48, 12, 43, 18, 41, 19, 43, 13, 45, 9, 49);
  poly('m', 15, 54, 17, 51, 22, 49, 24, 52, 19, 56);
  part('tail');
  ctx.restore();
  ctx.save();
  ctx.translate(lag, held ? -6 : Math.round(sit * 4));
  if (floats) part('hem');
  let side = 1;
  pair(() => {
    side *= -1;
    if (floats) { /* no legs */ } else if (held) {
      const kick = still ? 0 : Math.sin((t - drag.start) / 140) * side;
      const ankle = 28 + Math.round(kick * 4 + side * lag), bottom = 69 - Math.round(4 * Math.max(0, -kick));
      poly('k', 26, 52, 35, 52, ankle + 4, bottom - 3, ankle + 3, bottom, ankle - 3, bottom, ankle - 4, bottom - 4);
      poly('g', 28, 54, 33, 54, ankle + 2, bottom - 4, ankle - 2, bottom - 4);
      rect(ankle - 3, bottom - 4, 6, 3, 'a');
      rect(ankle - 2, bottom - 3, 2, 2, 'm');
    } else if (sit < 0.5) {
      poly('k', 27, 53, 36, 53, 36, 60, 34, 62, 24, 62, 24, 59, 27, 57);
      rect(28, 56, 6, 4, 'g');
      rect(26, 59, 5, 1, 'a');
    }
    ctx.save();
    if (waving && side === 1) {
      ctx.beginPath();
      ctx.rect(26, 35, 12, 25);
      ctx.clip();
    }
    poly('k', 25, 36, 36, 36, 36, 57, 26, 57, 24, 55, 20, 55, 17, 52, 18, 44, 21, 39);
    poly('g', 26, 38, 36, 38, 36, 55, 27, 55, 26, 51, 24, 53, 20, 52, 19, 48, 21, 43);
    poly('d', 26, 41, 36, 43, 36, 55, 28, 55, 27, 50, 25, 52, 23, 52);
    poly('a', 19, 47, 21, 42, 25, 40, 22, 44, 20, 49);
    poly('r', 19, 46, 24, 48, 24, 50, 19, 48);
    poly('k', 19, 50, 24, 51, 27, 45, 26, 53, 21, 54);
    rect(20, 51, 4, 2, 'a');
    rect(21, 52, 2, 1, 'm');
    poly('g', 29, 51, 32, 49, 36, 49, 36, 54, 29, 54);
    rect(31, 43, 2, 7, 'r');
    rect(31, 45, 1, 4, 'h');
    rect(31, 50, 2, 1, 'm');
    rect(26, 53, 10, 1, 'k');
    ctx.restore();
  });
  if (outfit === 'Original') part('body');
  if (outfit !== 'Original') {
    if (waving) {
      ctx.beginPath();
      ctx.rect(0, 0, 46, 64);
      ctx.clip();
    }
    wear(ctx, outfit, 'coat', t, polygon);
  }
  ctx.restore();
  if (sit > 0.2 && !floats) {
    ctx.save();
    ctx.translate(0, Math.round(4 * (1 - sit)));
    pair(() => {
      poly('k', 17, 55, 20, 51, 25, 51, 31, 57, 31, 61, 28, 63, 21, 63, 17, 60);
      poly('g', 19, 55, 21, 53, 25, 53, 29, 57, 29, 60, 27, 61, 22, 61, 19, 59);
      rect(21, 54, 2, 2, 'm');
      rect(24, 54, 2, 2, 'm');
      rect(22, 57, 4, 3, 'a');
    });
    ctx.restore();
  }
  ctx.save();
  ctx.translate(turn - Math.round(nap * 3), offset);
  pair(() => {
    poly('k', 15, 16, 14, 6, 17, 3, 23, 3, 29, 9, 36, 8, 36, 41, 25, 40, 16, 35, 12, 29, 14, 23);
    poly('f', 17, 17, 16, 7, 18, 5, 22, 5, 28, 11);
    poly('a', 18, 16, 18, 7, 22, 7, 26, 12);
    poly('d', 19, 15, 19, 9, 22, 9, 25, 12);
    poly('g', 13, 29, 16, 20, 20, 14, 27, 9, 36, 8, 36, 40, 23, 38);
    poly('a', 17, 19, 22, 13, 29, 9, 36, 8, 36, 10, 27, 11);
    poly('r', 14, 27, 18, 18, 24, 13, 31, 11, 36, 11, 36, 15, 26, 17, 19, 25, 19, 32, 25, 37, 18, 34);
    poly('h', 17, 21, 21, 16, 27, 13, 23, 16);
    poly('m', 16, 29, 19, 21, 25, 16, 31, 13, 36, 13, 36, 39, 25, 37, 19, 34);
    poly('f', 16, 29, 20, 24, 25, 21, 36, 18, 36, 38, 24, 36, 19, 33);
    poly('c', 17, 30, 24, 31, 36, 29, 36, 38, 26, 37, 20, 33);
    poly('k', 18, 27, 23, 21, 25, 16, 29, 13, 36, 13, 36, 34, 31, 34, 26, 32, 21, 32, 23, 30);
    poly('d', 19, 27, 23, 23, 26, 23, 26, 28, 21, 30, 23, 28);
  });
  part('ears');
  part('face');
  for (let x of [29, 37]) {
    let y = 17, blink = !still && t % 4100 < 155;
    if (asleep) {
      rect(x, y + 8, 6, 1, 'w');
      rect(x, y + 7, 1, 1, 'w');
      rect(x + 5, y + 7, 1, 1, 'w');
      continue;
    }
    if (blink || (outfit === 'Streetwear' && x === 29 && action > .38 && action < .65)) {
      rect(x, y + 7, 6, 1, 'w');
      continue;
    }
    rect(x + 2, y, 2, 15, 'w');
    rect(x + 1, y + 1, 4, 13, 'w');
    rect(x, y + 2, 6, 11, 'w');
    let dx = x + (look < 0 ? 1 : 2), lid = y + 7 + Math.round(lookY * 2), bottom = y + 12 + Math.round(lookY);
    let pupil = lid + Math.round(Math.max(0, lookY) * 2);
    rect(dx, lid, 3, bottom - lid, 'k');
    rect(dx + 1, bottom, 1, 1, 'k');
    rect(dx + 1 + look, pupil, 1, 2, 'w');
  }
  rect(34, 35, 4, 2, 'k');
  rect(35, 37, 2, 1, 'k');
  if (held || waving) {
    rect(33, 37, 1, 1, 'k');
    rect(38, 37, 1, 1, 'k');
  }
  pair(() => {
    poly('k', 21, 37, 26, 36, 31, 39, 32, 44, 29, 47, 23, 45, 20, 41);
    poly('r', 22, 38, 26, 37, 30, 40, 30, 44, 28, 45, 23, 43);
    poly('g', 24, 38, 28, 39, 30, 42, 28, 45, 25, 43);
    poly('k', 26, 38, 30, 40, 31, 43, 29, 44, 27, 43);
    rect(23, 39, 1, 3, 'h');
    rect(26, 39, 2, 1, 'm');
    rect(26, 40, 2, 3, 'g');
    rect(25, 40, 1, 3, 'a');
  });
  rect(31, 41, 10, 2, 'k');
  rect(32, 41, 8, 1, 'r');
  if (outfit !== 'Original') wear(ctx, outfit, 'head', still ? 0 : t * .012, polygon, action);
  if (t < until && !still) {
    rect(58, 11, 1, 7, 'r');
    rect(56, 14, 5, 1, 'r');
  }
  ctx.restore();
  if (waving) {
    const u = (t - helloAt) / 1e3;
    const raised = still ? 1 : Math.min(1, u / 0.24, (2.65 - u) / 0.25);
    const angle = still ? 0 : Math.sin((u - 0.24) * Math.PI * 3.1);
    const ex = 49 + Math.round(5 * raised), ey = 49 - Math.round(7 * raised);
    const px = ex + Math.round(raised * (2 + 3 * angle)), py = ey + Math.round(3 - 13 * raised + Math.abs(angle));
    poly('k', 44, 40, 49, 39, ex + 4, ey - 2, ex + 3, ey + 5, ex - 3, ey + 6, 43, 46);
    polygon(fabric?.[0] ?? colors.g, 46, 41, 49, 41, ex + 2, ey, ex, ey + 4, 45, 45);
    poly('k', ex - 4, ey + 3, px - 4, py, px + 4, py, ex + 4, ey + 3);
    poly('a', ex - 3, ey + 2, px - 3, py, px + 2, py, ex + 2, ey + 2);
    const cx = Math.round(px * 0.55 + ex * 0.45), cy = Math.round(py * 0.55 + ey * 0.45);
    rect(cx - 3, cy, 7, 2, 'r');
    ctx.save();
    ctx.translate(px, py);
    poly('k', -5, -3, -3, -5, 3, -5, 5, -3, 5, 3, 2, 5, -3, 5, -5, 2);
    rect(-4, -2, 8, 5, 'm');
    rect(-3, -4, 6, 7, 'm');
    rect(-2, 0, 4, 3, 'g');
    for (let j = -2; j <= 2; j += 2) rect(j, -3, 1, 2, 'k');
    ctx.restore();
  }
  if (action) drawAction(ctx, outfit, action);
  if (nap > 0) {
    ctx.save();
    ctx.translate(Math.round(-45 * (1 - nap)), 0);
    poly('k', 5, 45, 12, 44, 23, 50, 31, 52, 45, 50, 52, 54, 51, 59, 46, 62, 24, 63, 11, 59, 5, 52);
    poly('g', 7, 47, 12, 46, 23, 52, 32, 54, 45, 52, 50, 55, 49, 58, 45, 60, 24, 61, 13, 57, 7, 51);
    poly('m', 13, 47, 20, 50, 16, 58, 11, 55);
    poly('f', 13, 47, 20, 50, 18, 52, 13, 50);
    poly('m', 25, 52, 32, 54, 30, 61, 23, 61);
    poly('f', 25, 52, 32, 54, 31, 56, 25, 55);
    poly('f', 39, 53, 45, 52, 50, 55, 49, 58, 45, 60, 40, 60);
    ctx.restore();
    if (asleep) {
      const tick = still ? 1 : Math.floor(t / 480) % 4;
      for (let i = 0; i < 2; i++) {
        let x = 46 + i * 7, y = 12 - i * 6 - tick;
        rect(x, y, 5, 1, 'r');
        rect(x, y + 4, 5, 1, 'r');
        for (let j = 1; j < 4; j++) rect(x + 4 - j, y + j, 1, 1, 'r');
      }
    }
  }
  fade();
  ctx.restore();
}
