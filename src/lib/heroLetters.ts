import { HERO_CUES } from './heroCues';

// The two O's are the brand logo's eyes (design/logo/spec.md), drawn with the hero's own strokes:
// a flat lid at the O's rest middle, the socket shifting 2 : 4 toward the gaze, and a pupil at eye
// level that follows it. The lid stays put while the letter stretches, so the eye opens wider.
export const EYE = { lid: 116, shift: 68 / 6, pupil: 9, clearance: 3, lidFollow: 10, drop: 50 };
const fix = (n: number) => Math.round(n * 100) / 100;
const unit = (v: number) => Math.max(-1, Math.min(1, v));
/** `gaze` is left/right and `gazeY` up/down, each −1…1. The socket shifts 2 : 4 toward the gaze on both
    axes; the lid follows the vertical gaze (and a little more, like an eyelid), and the pupil stays at eye
    level looking level or up, but drops to the bottom of the window when looking down. */
export function eye(h: number, gaze = 1, gazeY = 0) {
  const g = unit(gaze), v = unit(gazeY), p = EYE.pupil, travel = 16 - p - EYE.clearance;
  const dy = v * EYE.shift, x0 = fix(34 + g * EYE.shift), lid = fix(EYE.lid + dy + v * EYE.lidFollow);
  const arc = h - 50 + dy, mid = x0 + 16;
  // Looking down moves the pupil at most `drop` below eye level, so a stretched eye does not sink it to the far end.
  const top = lid + p + EYE.clearance, bottom = Math.min(arc + travel, top + EYE.drop);
  let cx = mid + g * travel, cy = top + (bottom - top) * Math.max(0, v);
  if (cy > arc) { // inside the window's bottom curve: keep the pupil inside the arc
    const ox = cx - mid, oy = cy - arc, d = Math.hypot(ox, oy);
    if (d > travel) { cx = mid + ox * travel / d; cy = arc + oy * travel / d; }
  }
  return `M0 50A50 50 0 0 1 100 50V${h - 50}a50 50 0 0 1 -100 0Z`
    + `M${x0} ${lid}H${fix(x0 + 32)}V${fix(arc)}a16 16 0 0 1 -32 0Z`
    + `M${fix(cx - p)} ${fix(cy)}a${p} ${p} 0 1 0 ${2 * p} 0a${p} ${p} 0 1 0 ${-2 * p} 0Z`;
}
// Easing curves for the entrance (all map 0…1 → 0…1).
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const ease = {
  outCubic: (v: number) => 1 - (1 - v) ** 3,
  outQuint: (v: number) => 1 - (1 - v) ** 5,
  inOutCubic: (v: number) => v < .5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2,
  smooth: (v: number) => v * v * (3 - 2 * v),
};
/** A natural blink, 0 (open) → 1 (shut) → 0: closes quickly, opens more slowly. */
export const blinkCurve = (u: number) => u <= 0 || u >= 1 ? 0 : u < .38 ? ease.outCubic(u / .38) : 1 - ease.inOutCubic((u - .38) / .62);

/** One eye during the hero entrance, in its own box (x 0…w, y 0…h).
    `s` (0 → 1) is how far the letters have squeezed it: at 0 it is a wide-open round "lens" on screen (sx, sy are
    the wordmark's px per unit, so units are corrected for its stretch): a thinner ring, a large round opening and a
    big centred pupil, with no lid. At 1 it is exactly `eye(233, gaze)`. `settle` (0 → 1) eases the lid down, the
    pupil to eye level and the gaze toward its target. `blink` (0 open … 1 shut) drops the lid over the opening. */
export function introEye({ s, settle = s, sx, sy, gaze, blink = 0, start = 130 }: { s: number; settle?: number; sx: number; sy: number; gaze: number; blink?: number; start?: number }) {
  const lerp = (a: number, b: number, t = s) => a + (b - a) * t, k = sx / sy;
  const w0 = start, h0 = Math.min(233, start * k), w = lerp(w0, 100), h = lerp(h0, 233);
  const rx = w / 2, ry = lerp(h0 / 2, 50);
  const wallX = lerp(26, 34), wallY = lerp(26 * k, 34);
  const cw = w - 2 * wallX, crx = cw / 2, cry = ry - wallY;
  const top = wallY, bottom = h - ry, winBottom = bottom + cry;
  // The lid starts open (at the top of the opening) and settles at the eye's middle (116 of 233).
  const lid0 = lerp(top, h * EYE.lid / 233, settle);
  const lid = lid0 + clamp01(blink) * (winBottom - lid0);
  const g = unit(gaze) * settle, x0 = wallX + g * (2 * wallX) / 6, mid = x0 + crx;
  const prx = lerp(17, EYE.pupil), pry = lerp(17 * k, EYE.pupil);
  const cx = mid + g * (crx - prx - EYE.clearance);
  const cy = Math.max(lerp(h / 2, lid0 + pry + EYE.clearance, settle), lid0 + pry + EYE.clearance);
  const f = fix;
  let d = `M0 ${f(ry)}A${f(rx)} ${f(ry)} 0 0 1 ${f(w)} ${f(ry)}V${f(bottom)}A${f(rx)} ${f(ry)} 0 0 1 0 ${f(bottom)}Z`;
  // The opening below the lid. Above the top cap's widest point, or inside the bottom cap, the lid cuts a chord.
  const chord = (y: number, centre: number) => crx * Math.sqrt(clamp01(1 - ((y - centre) / cry) ** 2));
  if (lid < ry) {
    const half = chord(lid, ry);
    d += `M${f(mid - half)} ${f(lid)}H${f(mid + half)}A${f(crx)} ${f(cry)} 0 0 1 ${f(x0 + cw)} ${f(ry)}V${f(bottom)}`
      + `A${f(crx)} ${f(cry)} 0 0 1 ${f(x0)} ${f(bottom)}V${f(ry)}A${f(crx)} ${f(cry)} 0 0 1 ${f(mid - half)} ${f(lid)}Z`;
  } else if (lid <= bottom) d += `M${f(x0)} ${f(lid)}H${f(x0 + cw)}V${f(bottom)}A${f(crx)} ${f(cry)} 0 0 1 ${f(x0)} ${f(bottom)}Z`;
  else if (lid < winBottom - .3) {
    const half = chord(lid, bottom);
    d += `M${f(mid - half)} ${f(lid)}H${f(mid + half)}A${f(crx)} ${f(cry)} 0 0 1 ${f(mid - half)} ${f(lid)}Z`;
  }
  // The pupil hides behind the lid as it closes.
  if (cy - pry >= lid) d += `M${f(cx - prx)} ${f(cy)}A${f(prx)} ${f(pry)} 0 1 0 ${f(cx + prx)} ${f(cy)}A${f(prx)} ${f(pry)} 0 1 0 ${f(cx - prx)} ${f(cy)}Z`;
  return { d, w, h };
}

export const INTRO_END = HERO_CUES.squeeze + HERO_CUES.squeezeLength;
// How far each letter trails the one next to the eyes, so the word arrives like a train (left: C C A R, right: N H U B).
const TRAIL: Record<number, number> = { 3: 0, 2: 1, 1: 2, 0: 3, 6: 0, 7: 1, 8: 2, 9: 3 };
const TRAIL_STEP = 55;

/** Every letter at `t` ms into the entrance: path data and its offset in wordmark units. The OO eyes wake in the
    dark (round lenses, opening, then one natural blink); the other letters glide in from both sides on an ease-out
    quint, the outer ones trailing, and the nearest ones squeeze the eyes into the tall OO while the lids settle
    and the eyes turn to look right. At INTRO_END the wordmark is at rest. */
export function introFrame(t: number, sx: number, sy: number) {
  const C = HERO_CUES, L = C.squeezeLength;
  const opening = 1 - ease.outCubic(clamp01((t - C.wake) / C.wakeLength));
  const blink = Math.max(opening, blinkCurve((t - C.blink) / C.blinkLength));
  const travel = (i: number) => {
    const lag = TRAIL[i]! * TRAIL_STEP;
    return ease.outQuint(clamp01((t - C.squeeze - lag) / (L - lag)));
  };
  // The eyes give way only once the nearest letters reach them, over the last tenth of their travel (linearly, which
  // keeps a gap at every frame); the lids, pupils and gaze ease into place along with it.
  const s = clamp01((travel(3) - .9) / .1), settle = ease.smooth(s);
  return Array.from(WORD, (c, i) => {
    if (c === 'O') {
      const e = introEye({ s, settle, sx, sy, gaze: 1, blink });
      return { d: e.d, x: fix(offset(i) + 50 + (i === 4 ? -1 : 1) * 24 * (1 - s) - e.w / 2), y: fix((233 - e.h) / 2) };
    }
    const away = i < 4 ? -(offset(3) + 260) : 1050 - offset(6) + 160;
    return { d: glyph(c, 233) ?? '', x: fix(offset(i) + away * (1 - travel(i))), y: 0 };
  });
}

// Gaze from a horizontal position across the wordmark (0–1): the eyes sit near .485.
export const gazeAt = (x: number) => Math.max(-1, Math.min(1, (x - .485) / .25));
// Where each eye aims, in wordmark units: the window just under the lid at rest.
export const EYE_AIM_Y = 140;
/** Gaze of eye `i` (4 or 5) toward a point (ux, uy) in wordmark units, measured in screen pixels (sx, sy are
    px per unit), so the eyes look straight at the pointer on any screen shape. Full gaze is reached about 1.6
    eye-widths away; nearer than that it eases toward centre, so the eyes do not flick when the pointer is on them. */
export function gazeToward(i: number, ux: number, uy: number, sx: number, sy: number) {
  const dx = (ux - (offset(i) + 50)) * sx, dy = (uy - EYE_AIM_Y) * sy, len = Math.hypot(dx, dy);
  if (len < 1e-6) return { gx: 0, gy: 0 };
  const k = Math.min(1, len / (160 * sx)) * Math.SQRT2 / len;
  return { gx: unit(dx * k), gy: unit(dy * k) };
}
// While idle the eyes drift up and down on their own, slower rhythm, so with the sweep they trace a loop.
export const idleGazeY = (elapsed: number) => .7 * Math.sin(elapsed * Math.PI / 2.7);

// Freeze the top curves and crossbars at rest height. Only the lower strokes move.
export function glyph(c: string, h: number, right = h, gaze = 1, gazeY = 0) {
  const rest = 233;
  const m = rest * .51, b = h - 50, q = rest * .644;
  const arch = 'M0 50A50 50 0 0 1 100 50', base = `V${b}a50 50 0 0 1 -100 0`;
  const bowl = (start: number, end: number) => `M34 ${start}H50Q66 ${start} 66 ${start+17}V${end-17}Q66 ${end} 50 ${end}H34Z`;
  switch (c) {
    case 'O': return eye(h, gaze, gazeY);
    case 'C': return arch+`V84H66V50a16 16 0 0 0 -32 0V${b}a16 16 0 0 0 32 0V${h-84}H100`+base+'Z';
    case 'U': return 'M0 0H34V'+b+'a16 16 0 0 0 32 0V0H100'+base+'Z';
    case 'H': return `M0 0H34V${m-17}H66V0H100V${right}H66V${m+17}H34V${h}H0Z`;
    case 'A': return arch+`V${h}H66V${q+34}H34V${h}H0ZM34 50a16 16 0 0 1 32 0V${q}H34Z`;
    case 'N': return `M0 0H33L70 ${rest*.63}V0H100V${right}H67V${rest}L30 ${rest*.37}V${h}H0Z`;
    case 'R': return `M0 0H50Q100 0 100 50V${m-27}Q100 ${m+2} 78 ${m+9}Q100 ${m+17} 100 ${m+47}V${h}H66V${m+38}Q66 ${m+23} 50 ${m+23}H34V${h}H0Z`+bowl(34,m-11);
    case 'B': return `M0 0H50Q99 0 99 50V${m-35}Q99 ${m-9} 78 ${m}Q100 ${m+8} 100 ${m+37}V${b}Q100 ${h} 50 ${h}H0Z`+bowl(34,m-16)+bowl(m+16,h-34);
  }
}
export const WORD = 'RACCOONHUB';
export const offset = (index: number) => index * 102 + (index >= 7 ? 32 : 0);

// The right legs of N and H have their own stops because of the ear and disc.
export function stops(edge: Float32Array, left: number, sx: number, sy: number, floor: number, stacked: boolean) {
  function cap(i: number, from: number, to: number, round = false) {
    const origin = left + offset(i) * sx;
    let end = floor;
    for (let x = Math.floor(origin + from * sx); x < Math.ceil(origin + to * sx); x++) {
      const dx = Math.min(50, Math.abs((x + .5 - origin) / sx - 50));
      const inset = round ? 50 - Math.sqrt(2500 - dx * dx) : 0;
      end = Math.min(end, (edge[x] ?? floor * sy) / sy + inset);
    }
    return Math.max(233, end);
  }
  const limits = Array.from(WORD, (c, i) => cap(i, 0, 100, 'COU'.includes(c)));
  limits[6] = cap(6, 0, 30);
  limits[7] = cap(7, 0, 34);
  limits.push(cap(6, 67, 100), cap(7, 66, 100));
  if (stacked) {
    const near = Math.max(limits[1]!, limits[8]!);
    const shared = Math.min(limits[0]!, limits[9]!, near + Math.min(55 * sx / sy, .15 * (near - 233)));
    limits[0] = limits[9] = shared;
  }
  return limits;
}

export function heights(x: number, floor: number, limits: number[]) {
  return limits.map((cap, j) => {
    const i = j >= 10 ? j - 4 : j;
    const distance = i < 2 ? Math.max(0, x - 152 / 1050, 50 / 1050 - x) : Math.abs(x - (offset(i) + 50) / 1050);
    const influence = Math.max(0, Math.min(1, 1.47 - 2.9 * distance));
    return Math.min(cap, 233 + (floor - 233) * influence);
  });
}
