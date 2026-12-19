import { HERO_CUES, HERO_MORPH, LETTER_BEATS } from './heroCues';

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
export const INTRO_END = HERO_MORPH.end;

/** After the squeeze, land the phone letters at their safe heights without a visible snap. */
export function introStretchHeights(t: number, limits: readonly number[]) {
  const p = clamp01((t - INTRO_END) / HERO_CUES.phoneSettle);
  // Smoothstep is flat at either end, so the slide and the later stationary pose join cleanly.
  const settle = smoothStep(p);
  return limits.map(cap => 233 + (cap - 233) * settle);
}


// Approved vector expressions, in their own 100-unit eye coordinates.
export const INTRO_EXPRESSIONS: ReadonlyArray<{
  name: string; stroke: boolean; sides: readonly { d: string; mirror?: boolean }[];
}> = [
  { name: 'curious', stroke: false, sides: [{ d: 'M8 119C8 94 26 75 50 75C75 75 92 94 92 119V151C92 176 75 195 50 195C26 195 8 176 8 151Z M39 115a19 19 0 1 0 38 0a19 19 0 1 0 -38 0Z' }, { d: 'M8 119C8 94 26 75 50 75C75 75 92 94 92 119V151C92 176 75 195 50 195C26 195 8 176 8 151Z M39 115a19 19 0 1 0 38 0a19 19 0 1 0 -38 0Z' }] },
  { name: 'blink', stroke: true, sides: [{ d: 'M17 129 Q50 167 83 129' }, { d: 'M17 129 Q50 167 83 129' }] },
  { name: 'peek-right', stroke: false, sides: [{ d: 'M8 152V140C8 115 26 96 50 96C74 96 92 115 92 140V152Z M52 134a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z' }, { d: 'M8 152V140C8 115 26 96 50 96C74 96 92 115 92 140V152Z M52 134a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z' }] },
  { name: 'peek-left', stroke: false, sides: [{ d: 'M4 135C4 106 23 87 50 87C77 87 96 106 96 135C96 164 77 183 50 183C23 183 4 164 4 135Z M14 135a20 20 0 1 0 40 0a20 20 0 1 0 -40 0Z' }, { d: 'M4 135C4 106 23 87 50 87C77 87 96 106 96 135C96 164 77 183 50 183C23 183 4 164 4 135Z M14 135a20 20 0 1 0 40 0a20 20 0 1 0 -40 0Z' }] },
  { name: 'surprised', stroke: false, sides: [{ d: 'M2 135C2 105 21 85 50 85C79 85 98 105 98 135C98 165 79 185 50 185C21 185 2 165 2 135Z M37 135a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z' }, { d: 'M2 135C2 105 21 85 50 85C79 85 98 105 98 135C98 165 79 185 50 185C21 185 2 165 2 135Z M37 135a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z' }] },
  { name: 'grumpy', stroke: false, sides: [{ d: 'M9 105L91 130C91 156 74 176 51 176C27 176 9 158 9 135Z M34 142a16 16 0 1 0 32 0a16 16 0 1 0 -32 0Z' }, { d: 'M9 105L91 130C91 156 74 176 51 176C27 176 9 158 9 135Z M34 142a16 16 0 1 0 32 0a16 16 0 1 0 -32 0Z', mirror: true }] },
  { name: 'side-eye', stroke: false, sides: [{ d: 'M9 125H91V137C91 160 74 176 50 176C26 176 9 160 9 137Z M22 146a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z' }, { d: 'M9 115C9 101 17 93 32 93H53C75 93 91 110 91 132V134H9Z M22 114a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z' }] },
  { name: 'worried', stroke: false, sides: [{ d: 'M9 149C14 119 47 97 82 96C92 112 94 135 85 154C74 175 49 183 28 172C18 167 13 159 9 149Z M38 143a16 16 0 1 0 32 0a16 16 0 1 0 -32 0Z' }, { d: 'M9 149C14 119 47 97 82 96C92 112 94 135 85 154C74 175 49 183 28 172C18 167 13 159 9 149Z M38 143a16 16 0 1 0 32 0a16 16 0 1 0 -32 0Z', mirror: true }] },
  { name: 'dizzy', stroke: true, sides: [{ d: 'M27 108L73 162 M73 108L27 162' }, { d: 'M22 111L68 165 M68 111L22 165' }] },
  { name: 'squeeze', stroke: true, sides: [{ d: 'M22 113L77 135L22 157' }, { d: 'M78 113L23 135L78 157' }] },
];

const OPEN_WIDTH = 152;
const OUTER_TRAVEL = 64;
const PRESS_GAP = 2;
const ease = (v: number) => smoothStep(clamp01(v));

type Beat = typeof LETTER_BEATS[number];
const arrivals = new Map<number, Beat>(LETTER_BEATS.map(beat => [beat.index, beat]));
const side = (index: number) => index < 4 ? -1 : 1;
export const LETTER_RIPPLE_STEP = 17;

function impact(t: number) {
  // Fast compression, a small overshoot, then ease out instead of an idle bounce.
  if (t < 0 || t >= 230) return 0;
  const p = t / 230;
  return Math.sin(p * Math.PI * 2.35) * (1 - p) ** 2;
}

export function introFrame(t: number, sx: number, sy: number) {
  const beatIndex = LETTER_BEATS.findLastIndex(beat => t >= beat.hit);
  const beat = LETTER_BEATS[beatIndex];
  const previous = LETTER_BEATS[beatIndex - 1];
  const morph = ease((t - HERO_MORPH.start) / (HERO_MORPH.end - HERO_MORPH.start));
  const age = beat ? t - beat.hit : 0;
  const settle = beat ? ease(age / 145) : 0;
  const prior = previous?.pressure ?? 0;
  const packed = beat ? prior + (beat.pressure - prior) * settle : 0;
  const pressure = packed + (1 - packed) * morph;
  const kick = beat ? impact(age) * (1 - morph) : 0;
  const nudge = beat ? -side(beat.index) * 16 * kick : 0;
  const oncoming = LETTER_BEATS[beatIndex + 1];
  const glance = -.24 + 1.24 * ease((t - 265) / 370);
  const blend = beat ? ease(age / 75) : 0;
  // Travel from the impact point, through the OO, to the opposite bank.
  // Build both banks out from the eyes using their actual, temporarily compressed widths.
  const motion = Array.from(WORD, (_, i) => {
    const cue = arrivals.get(i);
    const strength = beat && cue && cue.hit <= beat.hit
      ? impact(age - Math.abs(beat.index - i) * LETTER_RIPPLE_STEP) * (1 - morph) : 0;
    const push = Math.max(0, strength), release = Math.max(0, -strength);
    const scaleX = 1 - .147 * push + .043 * release;
    const scaleY = 1 + .058 * push - .021 * release;
    return { scaleX, scaleY, width: 100 * scaleX,
      y: 116.5 * (1 - scaleY) - 9 * strength,
      gap: PRESS_GAP - 1.35 * push + 8 * release };
  });
  const rail = Array<number>(10);
  let edge = offset(4) - OUTER_TRAVEL * (1 - pressure) + nudge;
  for (let i = 3; i >= 0; i--) {
    const pos = motion[i]!;
    edge -= pos.gap + pos.width;
    rail[i] = edge;
  }
  edge = offset(5) + 100 + OUTER_TRAVEL * (1 - pressure) + nudge;
  for (let i = 6; i <= 9; i++) {
    const pos = motion[i]!;
    edge += pos.gap + (i === 7 ? 32 * morph : 0);
    rail[i] = edge;
    edge += pos.width;
  }
  return Array.from(WORD, (c, i) => {
    if (c !== 'O') {
      const cue = arrivals.get(i)!;
      const flight = ease((t - cue.start) / (cue.hit - cue.start));
      const outside = side(i) < 0 ? -132 : 1082;
      const pictureX = outside + (rail[i]! - outside) * flight;
      const { y, width, scaleX, scaleY } = motion[i]!;
      return { d: glyph(c, 233) ?? '', x: fix(pictureX), y: fix(y),
        width: fix(width), scaleX, scaleY, opacity: t < cue.start ? 0 : 1 };
    }
    const left = i === 4;
    const revealT = t - (left ? 38 : 116);
    const open = ease(revealT / 245);
    const opacity = fix(ease(revealT / 94));
    const bt = clamp01((t - HERO_CUES.blink - (left ? 0 : 18)) / HERO_CUES.blinkLength);
    const blink = Math.max(1 - open, Math.sin(Math.PI * bt) ** 2);
    const close = ease((blink - .39) / .49);
    const lift = Math.min(13, 4 / Math.max(sy, .001)) * (1 - open);
    const aim = glance + (oncoming ? side(oncoming.index) * .2 * ease((t - oncoming.start) / 240) : 0);
    const e = introEye({ s: pressure, sx, sy, gaze: aim, start: OPEN_WIDTH });
    const outer = offset(i) + (left ? -1 : 1) * OUTER_TRAVEL * (1 - pressure) + (left ? 0 : 100) + nudge;
    const x = fix(left ? outer : outer - e.w);
    const expressions = INTRO_EXPRESSIONS.map(({ name }) => {
      const base = name === 'curious' ? (1 - close) * (beatIndex === 0 ? 1 - blend : Number(!beat))
        : name === 'blink' ? close * Number(!beat) : 0;
      const reaction = name === beat?.expression ? blend : name === previous?.expression ? 1 - blend : 0;
      const kx = e.w * (reaction > 0 ? .0095 : .0081) * (1 - .09 * kick);
      const height = name === 'curious' ? 1 - .72 * blink : name === 'blink' ? .52 + .48 * close : 1 + .24 * kick;
      const ky = kx * sx / Math.max(sy, .001) * height;
      const centerY = 116.5 + lift - 9 * kick;
      const centerX = x + e.w / 2 + (reaction === 0 ? .035 * e.w * ease((t - 250) / 190) : 0);
      return { opacity: fix((base + reaction) * (1 - morph) * opacity),
        transform: `translate(${fix(centerX - kx * 50)} ${fix(centerY - ky * 135)}) scale(${kx} ${ky})` };
    });
    return { d: e.d, x, y: fix((233 - e.h) / 2 + lift), width: e.w,
      opacity, inkOpacity: fix(morph * opacity), expressions };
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
