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
/** An almond shape at the opening, then the exact wordmark O at full compression. */
export function introEye({ s, sx, sy, gaze, blink = 0, start = 152 }: {
  s: number; sx: number; sy: number; gaze: number; blink?: number; start?: number;
}) {
  if (s >= 1) return { d: eye(233, gaze), w: 100, h: 233 };
  const lerp = (a: number, b: number) => a + (b - a) * s, k = sx / sy;
  const blinkAmount = unit(Math.max(0, blink));
  const w0 = start, h0 = Math.min(233, start * .72 * k) * (1 - .9 * blinkAmount);
  const w = lerp(w0, 100), h = lerp(h0, 233);
  const ry = lerp(h0 / 2, 50);
  const wallX = lerp(.22 * w0, 34), wallY = lerp(.22 * h0, 34);
  const cw = w - 2 * wallX, crx = cw / 2, cry = ry - wallY;
  const lid0 = lerp(.34 * h0, EYE.lid), bottom = h - ry, winBottom = bottom + cry;
  const lid = lid0 + blinkAmount * (winBottom - lid0);
  const g = unit(gaze), x0 = wallX + g * (2 * wallX) / 6, mid = x0 + crx;
  const prx = lerp(.12 * w0, EYE.pupil), pry = lerp(.135 * h0, EYE.pupil);
  const cx = mid + g * Math.max(0, crx - prx - EYE.clearance);
  const cy = lid0 + pry + lerp(Math.min(EYE.clearance, h0 * .033), EYE.clearance);
  const f = fix;
  // Sharper side corners distinguish the opening eyes from rounded badges. These
  // control points converge to the wordmark O's semicircular caps during the squeeze.
  const cornerX = lerp(.115 * w, 0), shoulder = lerp(.30 * w, .22386 * w), cornerY = ry * lerp(.25, .44772);
  let d = `M0 ${f(ry)}C${f(cornerX)} ${f(cornerY)} ${f(shoulder)} 0 ${f(w / 2)} 0`
    + `S${f(w - cornerX)} ${f(cornerY)} ${f(w)} ${f(ry)}V${f(bottom)}`
    + `C${f(w - cornerX)} ${f(h - cornerY)} ${f(w - shoulder)} ${f(h)} ${f(w / 2)} ${f(h)}`
    + `S${f(cornerX)} ${f(h - cornerY)} 0 ${f(bottom)}Z`;
  // The window is the counter below the lid; once the lid passes into the bottom curve it is cut by a chord.
  if (lid <= bottom) d += `M${f(x0)} ${f(lid)}H${f(x0 + cw)}V${f(bottom)}A${f(crx)} ${f(cry)} 0 0 1 ${f(x0)} ${f(bottom)}Z`;
  else if (lid < winBottom - .3) {
    const half = crx * Math.sqrt(1 - ((lid - bottom) / cry) ** 2);
    d += `M${f(mid - half)} ${f(lid)}H${f(mid + half)}A${f(crx)} ${f(cry)} 0 0 1 ${f(mid - half)} ${f(lid)}Z`;
  }
  // The pupil hides behind the lid as it closes.
  if (cy - pry >= lid) d += `M${f(cx - prx)} ${f(cy)}A${f(prx)} ${f(pry)} 0 1 0 ${f(cx + prx)} ${f(cy)}A${f(prx)} ${f(pry)} 0 1 0 ${f(cx - prx)} ${f(cy)}Z`;
  return { d, w, h };
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothStep = (v: number) => v * v * (3 - 2 * v);
export const INTRO_END = HERO_CUES.squeeze + HERO_CUES.squeezeLength;

/** After the squeeze, land the phone letters at their safe heights without a visible snap. */
export function introStretchHeights(t: number, limits: readonly number[]) {
  const p = clamp01((t - INTRO_END) / HERO_CUES.phoneSettle);
  // Smoothstep is flat at either end, so the slide and the later stationary pose join cleanly.
  const settle = smoothStep(p);
  return limits.map(cap => 233 + (cap - 233) * settle);
}


const OPEN_WIDTH = 152;
const INNER_INSET = 12;
const PRESS_GAP = 2;

/**
 * The lead reaches the eye first and waits. Trailing gaps close back-to-front,
 * so its final push comes from the rest of the row catching up, not from a second independent move.
 */
function packLetters(p: number, offstage: number, contact: number, hitAt: number) {
  const frontLoad = hitAt + .075;
  const duration = 1 - frontLoad;
  const close = (depth: number) => smoothStep(clamp01((p - frontLoad + (depth - 1) * .065) / duration));
  const lead = p < hitAt
    ? offstage + (contact - offstage) * smoothStep(p / hitAt)
    : contact * (1 - close(1));
  const room = [0];
  for (let depth = 1; depth <= 3; depth++) {
    room.push(room[depth - 1]! + 42 * (1 - close(depth)));
  }
  return { lead, room };
}

/** Each eye's width is driven by the actual advancing edge of its neighbour, not a separate clock. */
export function introFrame(t: number, sx: number, sy: number) {
  const p = clamp01((t - HERO_CUES.squeeze) / HERO_CUES.squeezeLength);
  const leftOuter = offset(4) + 100 - INNER_INSET - OPEN_WIDTH;
  const rightOuter = offset(5) + INNER_INSET + OPEN_WIDTH;
  const leftBank = packLetters(p, -(offset(3) + 260), leftOuter - PRESS_GAP - (offset(3) + 100), .57);
  const rightBank = packLetters(p, 1050 - offset(6) + 160, rightOuter + PRESS_GAP - offset(6), .65);
  const cEdge = offset(3) + 100 + leftBank.lead;
  const nEdge = offset(6) + rightBank.lead;
  const glance = -.24 + 1.24 * smoothStep(clamp01((t - 265) / 370));
  return Array.from(WORD, (c, i) => {
    if (c === 'O') {
      const left = i === 4;
      const restOuter = left ? offset(4) : offset(5) + 100;
      const openOuter = left ? leftOuter : rightOuter;
      const outer = left ? Math.max(openOuter, cEdge + PRESS_GAP) : Math.min(openOuter, nEdge - PRESS_GAP);
      const s = clamp01((outer - openOuter) / (restOuter - openOuter));
      const revealT = t - (left ? 38 : 116);
      const open = smoothStep(clamp01(revealT / 245));
      const opacity = fix(smoothStep(clamp01(revealT / 94)));
      const bt = clamp01((t - HERO_CUES.blink - (left ? 0 : 18)) / HERO_CUES.blinkLength);
      const blink = Math.max(1 - open, Math.sin(Math.PI * bt) ** 2);
      const flinch = (left ? -.54 : .2) * Math.sin(Math.PI * s);
      const e = introEye({ s, sx, sy, gaze: glance + flinch, blink });
      // A very small staggered lift on entry; once touched, the horizontal shove
      // and the eye lengthening under pressure are the only motion of the outlines.
      const lift = Math.min(13, 4 / Math.max(sy, .001)) * (1 - open);
      return { d: e.d, x: fix(left ? outer : outer - e.w), y: fix((233 - e.h) / 2 + lift), width: e.w, opacity };
    }
    // Keep N and H together under load; release the normal HUB word space on the settle.
    const builtInWordSpace = i >= 7 ? 32 * (1 - smoothStep(clamp01((p - .84) / .16))) : 0;
    const x = i < 4
      ? offset(i) + leftBank.lead - leftBank.room[3 - i]!
      : offset(i) + rightBank.lead + rightBank.room[i - 6]! - builtInWordSpace;
    return { d: glyph(c, 233) ?? '', x: fix(x), y: 0, width: 100, opacity: 1 };
  });
}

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
