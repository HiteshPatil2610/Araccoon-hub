// Round 3: abstract geometric marks with a premium app-icon treatment (crimson / black / white only).
// Run: node design/logo/glyphs-premium.mjs → design/logo/premium/*.svg and premium-preview.png
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../package.json'));
const sharp = require('sharp');
const INK = '#0A0A0A';
const c = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// Each glyph: body(fill, tone) where tone gives two extra shades for faceted shapes. 100 × 100 grid.
export const marks = {
  visor: {
    name: 'Visor',
    scale: .8,
    idea: 'A letterbox band with two perfect lenses: the raccoon’s mask, drawn like cinema widescreen.',
    body: (f) => `<path fill-rule="evenodd" fill="${f}" d="M18 32 H82 a18 18 0 0 1 0 36 H57 L50 60 L43 68 H18 a18 18 0 0 1 0 -36 Z ${c(32, 50, 9)} ${c(68, 50, 9)}"/>`,
  },

  rmark: {
    name: 'R mark',
    idea: 'A geometric R: a square stem, a perfect bowl whose counter is an eye, and a sharp leg.',
    body: (f) => `<g fill="${f}"><rect x="20" y="10" width="19" height="80"/><path fill-rule="evenodd" d="M30 10 H52 A26 26 0 0 1 52 62 H30 Z ${c(52, 36, 9)}"/><path d="M45 56 H65 L83 90 H62 Z"/></g>`,
  },
  rings: {
    name: 'Rings',
    scale: .78,
    idea: 'A sphere cut by bands that narrow towards the top: the ringed tail as a cinematic sunset.',
    defs: '<clipPath id="sun"><circle cx="50" cy="50" r="38"/></clipPath>',
    body: (f) => `<g fill="${f}" clip-path="url(#sun)"><rect x="0" y="10" width="100" height="40"/><rect x="0" y="55" width="100" height="10"/><rect x="0" y="70" width="100" height="7"/><rect x="0" y="82" width="100" height="5"/></g>`,
  },


};

// ---------- premium rendering ----------
const themes = {
  crimson: { tile: ['#E8394A', '#B51A29', '#650A13'], hi: 0.30, glyph: ['#FFFFFF', '#F1E3E4'], tones: ['rgba(255,255,255,.72)', 'rgba(255,255,255,.42)'] },
  black: { tile: ['#2E2E2E', '#111111', '#000000'], hi: 0.14, glyph: ['#F0404E', '#A3121F'], tones: ['rgba(200,32,47,.72)', 'rgba(200,32,47,.45)'] },
};
function premium(key, themeKey) {
  const m = marks[key], t = themes[themeKey];
  const defs = `<linearGradient id="tg" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${t.tile[0]}"/><stop offset=".55" stop-color="${t.tile[1]}"/><stop offset="1" stop-color="${t.tile[2]}"/></linearGradient>`
    + `<radialGradient id="hl" cx=".3" cy="0" r=".9"><stop offset="0" stop-color="#fff" stop-opacity="${t.hi}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="gg" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="90"><stop offset="0" stop-color="${t.glyph[0]}"/><stop offset="1" stop-color="${t.glyph[1]}"/></linearGradient>`
    + `<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4"/><feOffset dy="2.6"/><feComponentTransfer><feFuncA type="linear" slope=".38"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`
    + (m.defs ?? '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>${defs}</defs>`
    + `<rect width="100" height="100" rx="22.5" fill="url(#tg)"/><rect width="100" height="100" rx="22.5" fill="url(#hl)"/>`
    + `<rect x=".5" y=".5" width="99" height="99" rx="22" fill="none" stroke="#fff" stroke-opacity=".12"/>`
    + `<g filter="url(#sh)"><g transform="translate(${50 - 50 * (m.scale ?? .7)} ${50 - 50 * (m.scale ?? .7)}) scale(${m.scale ?? .7})">${m.body('url(#gg)', t.tones)}</g></g></svg>`;
}
const flat = (key, fill = INK) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${marks[key].defs ? `<defs>${marks[key].defs}</defs>` : ''}${marks[key].body(fill)}</svg>`;

const out = join(here, 'premium');
mkdirSync(out, { recursive: true });
for (const k of Object.keys(marks)) {
  writeFileSync(join(out, `${k}-flat.svg`), flat(k));
  writeFileSync(join(out, `${k}-crimson.svg`), premium(k, 'crimson'));
  writeFileSync(join(out, `${k}-black.svg`), premium(k, 'black'));
}

// Preview: crimson icon, black icon, flat ink, 32 px and 16 px (enlarged without smoothing).
const png = (s, n) => sharp(Buffer.from(s), { density: 400 }).resize(n, n).png().toBuffer();
const rows = [];
for (const k of Object.keys(marks)) {
  const big = await Promise.all([png(premium(k, 'crimson'), 180), png(premium(k, 'black'), 180),
    sharp(Buffer.from(flat(k)), { density: 400 }).resize(180, 180).flatten({ background: '#fff' }).png().toBuffer()]);
  const small = await Promise.all([32, 16].map((n) => png(premium(k, 'crimson'), n)
    .then((b) => sharp(b).resize(180, 180, { kernel: 'nearest' }).png().toBuffer())));
  rows.push([...big, ...small]);
}
await sharp({ create: { width: 5 * 195 + 15, height: rows.length * 195 + 15, channels: 3, background: '#ECEAE6' } })
  .composite(rows.flatMap((r, y) => r.map((b, x) => ({ input: b, left: 15 + x * 195, top: 15 + y * 195 }))))
  .png().toFile(join(here, 'premium-preview.png'));
console.log('wrote', Object.keys(marks).length, 'marks');
