// Round 5: the owner's Illustrator sketch, redrawn with clean numbers.
// Tall O's with a heavy top wall, an eyelid filling the upper half of each counter, a pupil below it.
// Run: node design/logo/glyphs-lids.mjs → design/logo/lids/*.svg and lids-preview.png
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../package.json'));
const sharp = require('sharp');
const INK = '#0A0A0A';
const c = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// Geometry in u (one O = 100u wide), measured from the sketch and rounded.
export const L = { h: 270, side: 28, top: 40, bottom: 28, lid: 135, gap: 14, pupilR: 13, pupilDx: 2 };
// O with only the counter's lower part open (the upper part is the closed lid).
// The open part of the eye (below the lid): the "window" the pupil sits in.
function win(g = L) {
  const x0 = g.side, x1 = 100 - g.side, r = (x1 - x0) / 2, yb = g.h - g.bottom;
  return `M${x0} ${g.lid}H${x1}V${yb - r}a${r} ${r} 0 0 1 ${-2 * r} 0Z`;
}
function eye(g = L) {
  return `M0 50A50 50 0 0 1 100 50V${g.h - 50}a50 50 0 0 1 -100 0Z ${win(g)}`;
}

export const variants = {
  drawn: { name: 'As drawn', idea: 'Your sketch: the pupil floats in the open half, 35u below the lid.', cy: 170 },
  tucked: { name: 'Tucked', idea: 'The pupil sits just under the lid with a 4u gap: a sly, sideways look.', cy: L.lid + L.pupilR + 4 },
  peek: { name: 'Peeking', idea: 'The pupil slides partly behind the lid: the slyest, most cinematic look.', cy: L.lid + 6 },
  peekbig: { name: 'Peeking, open', idea: 'Lid raised to 112u and a bigger R17 pupil peeking under it: more eye, less pill.', g: { lid: 112, pupilR: 17 }, cy: 112 + 7 },
  tuckbig: { name: 'Tucked, open', idea: 'Lid at 112u, an R16 pupil tucked 3u under it: clear eyes with a heavy brow.', g: { lid: 112, pupilR: 16 }, cy: 112 + 16 + 3 },
};

// colours: { glyph, window (optional fill for the open part), pupil }. Pupils are clipped to the
// window so a pupil that slides under the lid is hidden by it, never drawn on top of it.
function body(v, colours) {
  const { glyph, window: windowFill, pupil = glyph } = typeof colours === 'string' ? { glyph: colours } : colours;
  const g = { ...L, ...(v.g ?? {}) };
  const w = 200 + g.gap, s = 100 / Math.max(g.h, w), px = 50 + g.pupilDx, dx = 100 + g.gap;
  const both = (d) => `<path d="${d}"/><path transform="translate(${dx} 0)" d="${d}"/>`;
  return `<g transform="translate(${((100 - w * s) / 2).toFixed(2)} ${((100 - g.h * s) / 2).toFixed(2)}) scale(${s.toFixed(4)})">`
    + `<clipPath id="win">${both(win(g))}</clipPath>`
    + `<g fill="${glyph}" fill-rule="evenodd">${both(eye(g))}</g>`
    + (windowFill ? `<g fill="${windowFill}">${both(win(g))}</g>` : '')
    + `<path clip-path="url(#win)" fill="${pupil}" d="${c(px, v.cy, g.pupilR)} ${c(dx + px, v.cy, g.pupilR)}"/></g>`;
}

const themes = {
  // Owner's choice (19 Dec 2026): pupils match the eyes; the window shows the tile.
  // (Tried and rejected the same day: black pupils, and a white window on the dark icon.)
  crimson: { tile: ['#E8394A', '#B51A29', '#650A13'], hi: 0.30, glyph: ['#FFFFFF', '#F1E3E4'] },
  black: { tile: ['#2E2E2E', '#111111', '#000000'], hi: 0.14, glyph: ['#F0404E', '#A3121F'] },
};
export function premium(v, theme, scale = 0.8) {
  const t = themes[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>`
    + `<linearGradient id="tg" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${t.tile[0]}"/><stop offset=".55" stop-color="${t.tile[1]}"/><stop offset="1" stop-color="${t.tile[2]}"/></linearGradient>`
    + `<radialGradient id="hl" cx=".3" cy="0" r=".9"><stop offset="0" stop-color="#fff" stop-opacity="${t.hi}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="gg" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="90"><stop offset="0" stop-color="${t.glyph[0]}"/><stop offset="1" stop-color="${t.glyph[1]}"/></linearGradient>`
    + `<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4"/><feOffset dy="2.6"/><feComponentTransfer><feFuncA type="linear" slope=".38"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
    + `<rect width="100" height="100" rx="22.5" fill="url(#tg)"/><rect width="100" height="100" rx="22.5" fill="url(#hl)"/>`
    + `<rect x=".5" y=".5" width="99" height="99" rx="22" fill="none" stroke="#fff" stroke-opacity=".12"/>`
    + `<g filter="url(#sh)"><g transform="translate(${50 - 50 * scale} ${50 - 50 * scale}) scale(${scale})">${body(v, { glyph: 'url(#gg)' })}</g></g></svg>`;
}
const flat = (v, fill = INK) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body(v, fill)}</svg>`;

const out = join(here, 'lids');
mkdirSync(out, { recursive: true });
for (const [k, v] of Object.entries(variants)) {
  writeFileSync(join(out, `${k}-flat.svg`), flat(v));
  writeFileSync(join(out, `${k}-crimson.svg`), premium(v, 'crimson'));
  writeFileSync(join(out, `${k}-black.svg`), premium(v, 'black'));
}

const png = (s, n) => sharp(Buffer.from(s), { density: 400 }).resize(n, n).png().toBuffer();
const up = (b) => sharp(b).resize(180, 180, { kernel: 'nearest' }).png().toBuffer();
const rows = [];
for (const v of Object.values(variants)) {
  rows.push(await Promise.all([png(premium(v, 'crimson'), 180), png(premium(v, 'black'), 180),
    sharp(Buffer.from(flat(v)), { density: 400 }).resize(180, 180).flatten({ background: '#fff' }).png().toBuffer(),
    png(premium(v, 'crimson'), 32).then(up), png(premium(v, 'crimson', 0.86), 16).then(up)]));
}
await sharp({ create: { width: 5 * 195 + 15, height: rows.length * 195 + 15, channels: 3, background: '#ECEAE6' } })
  .composite(rows.flatMap((r, y) => r.map((b, x) => ({ input: b, left: 15 + x * 195, top: 15 + y * 195 }))))
  .png().toFile(join(here, 'lids-preview.png'));
console.log('wrote', Object.keys(variants).length, 'variants');
