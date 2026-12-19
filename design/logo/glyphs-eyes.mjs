// Round 4: the owner's pick. The Lens becomes two eyes drawn as the hero wordmark's tall "OO".
// The O geometry is the hero's own (src/lib/heroLetters.ts at rest height 233): a 100-wide stadium
// with a 32-wide counter, letters 102 apart. Run: node design/logo/glyphs-eyes.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../package.json'));
const sharp = require('sharp');
const INK = '#0A0A0A';
const c = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// One hero O at height h (counter keeps the hero's 34-unit walls).
const O = (h = 233, wall = 34) => { const r = 50 - wall; return `M0 50A50 50 0 0 1 100 50V${h - 50}a50 50 0 0 1 -100 0Z M${wall} 50a${r} ${r} 0 0 1 ${2 * r} 0V${h - 50}a${r} ${r} 0 0 1 ${-2 * r} 0Z`; };

// Variants: pupil position/size inside each counter, letter gap, height.
const variants = {
  glance: { name: 'Glance', idea: 'Big pupils tucked into the top right of each eye: it has just spotted something on the shelf.', pupil: { dx: 2, y: 51, r: 11 } },
  lookup: { name: 'Look up', idea: 'Pupils filling the top of each eye: wide-eyed and curious.', pupil: { dx: 0, y: 51, r: 13 } },
  glint: { name: 'Glint', idea: 'A smaller glint high in each eye, the closest to the Lens you liked.', pupil: { dx: 4, y: 54, r: 8 } },
  tall: { name: 'Tall glance', idea: 'Glance, stretched taller like the hero letters when they move.', h: 270, pupil: { dx: 2, y: 51, r: 11 } },
  open: { name: 'Glance, open gap', idea: 'Glance with a wider gap between the eyes, for clearer small sizes.', gap: 14, pupil: { dx: 2, y: 51, r: 11 } },
};

function body(v, fill, { nano = false } = {}) {
  const h = v.h ?? 233, gap = v.gap ?? 2, w = 200 + gap, s = 100 / Math.max(h, w);
  const wall = nano ? 27 : 34, p = nano ? { dx: 1, y: 52, r: 17 } : v.pupil;
  const pupils = `${c(50 + p.dx, p.y, p.r)} ${c(150 + gap + p.dx, p.y, p.r)}`;
  return `<g transform="translate(${((100 - w * s) / 2).toFixed(2)} ${((100 - h * s) / 2).toFixed(2)}) scale(${s.toFixed(4)})" fill="${fill}">`
    + `<path fill-rule="evenodd" d="${O(h, wall)}"/><path fill-rule="evenodd" transform="translate(${100 + gap} 0)" d="${O(h, wall)}"/>`
    + `<path d="${pupils}"/></g>`;
}

// Same premium treatment as round 3.
const themes = {
  crimson: { tile: ['#E8394A', '#B51A29', '#650A13'], hi: 0.30, glyph: ['#FFFFFF', '#F1E3E4'] },
  black: { tile: ['#2E2E2E', '#111111', '#000000'], hi: 0.14, glyph: ['#F0404E', '#A3121F'] },
};
function premium(v, theme, { scale = .7, nano = false } = {}) {
  const t = themes[theme];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>`
    + `<linearGradient id="tg" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${t.tile[0]}"/><stop offset=".55" stop-color="${t.tile[1]}"/><stop offset="1" stop-color="${t.tile[2]}"/></linearGradient>`
    + `<radialGradient id="hl" cx=".3" cy="0" r=".9"><stop offset="0" stop-color="#fff" stop-opacity="${t.hi}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="gg" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="90"><stop offset="0" stop-color="${t.glyph[0]}"/><stop offset="1" stop-color="${t.glyph[1]}"/></linearGradient>`
    + `<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4"/><feOffset dy="2.6"/><feComponentTransfer><feFuncA type="linear" slope=".38"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
    + `<rect width="100" height="100" rx="22.5" fill="url(#tg)"/><rect width="100" height="100" rx="22.5" fill="url(#hl)"/>`
    + `<rect x=".5" y=".5" width="99" height="99" rx="22" fill="none" stroke="#fff" stroke-opacity=".12"/>`
    + `<g filter="url(#sh)"><g transform="translate(${50 - 50 * scale} ${50 - 50 * scale}) scale(${scale})">${body(v, 'url(#gg)', { nano })}</g></g></svg>`;
}
const flat = (v, fill = INK) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${body(v, fill)}</svg>`;

const out = join(here, 'eyes');
mkdirSync(out, { recursive: true });
for (const [k, v] of Object.entries(variants)) {
  writeFileSync(join(out, `${k}-flat.svg`), flat(v));
  writeFileSync(join(out, `${k}-crimson.svg`), premium(v, 'crimson'));
  writeFileSync(join(out, `${k}-black.svg`), premium(v, 'black'));
  writeFileSync(join(out, `${k}-nano.svg`), premium(v, 'crimson', { scale: .82, nano: true }));
}

const png = (s, n) => sharp(Buffer.from(s), { density: 400 }).resize(n, n).png().toBuffer();
const up = (b) => sharp(b).resize(180, 180, { kernel: 'nearest' }).png().toBuffer();
const rows = [];
for (const v of Object.values(variants)) {
  rows.push(await Promise.all([png(premium(v, 'crimson'), 180), png(premium(v, 'black'), 180),
    sharp(Buffer.from(flat(v)), { density: 400 }).resize(180, 180).flatten({ background: '#fff' }).png().toBuffer(),
    png(premium(v, 'crimson'), 32).then(up), png(premium(v, 'crimson', { scale: .82, nano: true }), 16).then(up)]));
}
await sharp({ create: { width: 5 * 195 + 15, height: rows.length * 195 + 15, channels: 3, background: '#ECEAE6' } })
  .composite(rows.flatMap((r, y) => r.map((b, x) => ({ input: b, left: 15 + x * 195, top: 15 + y * 195 }))))
  .png().toFile(join(here, 'eyes-preview.png'));
console.log('wrote', Object.keys(variants).length, 'variants');
