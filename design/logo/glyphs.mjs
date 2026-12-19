// Symbol-only exploration (round 2): one-colour glyphs with negative-space features.
// Run: node design/logo/glyphs.mjs  → design/logo/glyphs/*.svg and glyphs-preview.png
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../package.json'));
const sharp = require('sharp');
const RED = '#C8202F', INK = '#0A0A0A';

const c = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// Each glyph is drawn in a 100 × 100 box and filled with one colour (`fill`).
export const glyphs = {
  bandit: {
    name: 'Bandit',
    idea: 'The raccoon reduced to ears and mask, eyes cut out. The mask is the face.',
    body: (f) => `<path fill-rule="evenodd" fill="${f}" d="M6 70 C10 54 18 46 26 42 L22 24 Q22 17 29 20 L42 32 Q50 30 58 32 L71 20 Q78 17 78 24 L74 42 C82 46 90 54 94 70 C86 78 74 84 64 80 Q56 76 50 78 Q44 76 36 80 C26 84 14 78 6 70 Z ${c(33, 61, 8)} ${c(67, 61, 8)}"/>`,
  },
  spotter: {
    name: 'Spotter',
    idea: 'Bandit, with pupils glancing up and right: it has just spotted the find.',
    body: (f) => `<path fill-rule="evenodd" fill="${f}" d="M6 70 C10 54 18 46 26 42 L22 24 Q22 17 29 20 L42 32 Q50 30 58 32 L71 20 Q78 17 78 24 L74 42 C82 46 90 54 94 70 C86 78 74 84 64 80 Q56 76 50 78 Q44 76 36 80 C26 84 14 78 6 70 Z ${c(33, 61, 9)} ${c(67, 61, 9)}"/><path fill="${f}" d="${c(36, 58.5, 4)} ${c(70, 58.5, 4)}"/>`,
  },
  peek: {
    name: 'Peek',
    idea: 'Ears, cheek tufts and eyes rising over the rim of a box: the raccoon checking a find.',
    body: (f) => `<path fill-rule="evenodd" fill="${f}" d="M15 72 L15 64 L6 58 L16 52 C19 42 25 36 32 33 L29 19 Q29 13 35 15 L45 27 Q50 26 55 27 L65 15 Q71 13 71 19 L68 33 C75 36 81 42 84 52 L94 58 L85 64 L85 72 Z ${c(38, 57, 7)} ${c(62, 57, 7)}"/><path fill="${f}" d="M10 78 H90 a6 6 0 0 1 0 12 H10 a6 6 0 0 1 0 -12 Z"/>`,
  },
  nighteyes: {
    name: 'Night eyes',
    idea: 'Only the mask and two eyes, the way the hero opens in the dark.',
    body: (f) => `<path fill-rule="evenodd" fill="${f}" d="M4 50 C14 35 34 33 50 43 C66 33 86 35 96 50 C90 66 72 72 60 64 L50 58 L40 64 C28 72 10 66 4 50 Z ${c(30, 51, 9)} ${c(70, 51, 9)}"/>`,
  },
  curl: {
    name: 'Ringed curl',
    idea: 'The ringed tail curled into a loop: the hub, in the raccoon’s stripes.',
    body: (f) => `<path d="M50 20 A30 30 0 1 1 22.6 62.2" fill="none" stroke="${f}" stroke-width="22" stroke-dasharray="26 7"/>`,
  },
  hand: {
    name: 'Picker’s hand',
    idea: 'A raccoon’s long-fingered hand, the hand that picks the finds.',
    body: (f) => `<g fill="${f}"><ellipse cx="50" cy="70" rx="20" ry="17"/>${[-62, -31, 0, 31, 62].map((a) => `<rect x="45" y="${a === 0 ? 14 : 20}" width="10" height="${a === 0 ? 46 : 40}" rx="5" transform="rotate(${a} 50 66)"/>`).join('')}</g>`,
  },
  roundears: {
    name: 'Spotter, round ears',
    idea: 'Spotter with true raccoon ears: rounded, set wide, so it never reads as a cat.',
    body: (f) => `<path fill-rule="evenodd" fill="${f}" d="M6 70 C10 56 17 48 24 44 C16 34 17 20 28 18 C36 17 41 24 43 31 Q50 29.5 57 31 C59 24 64 17 72 18 C83 20 84 34 76 44 C83 48 90 56 94 70 C86 78 74 84 64 80 Q56 76 50 78 Q44 76 36 80 C26 84 14 78 6 70 Z ${c(33, 61, 9)} ${c(67, 61, 9)} M27 33 C26 27 28 24 31 24 C34 24 36 27 37 31 Z M73 33 C74 27 72 24 69 24 C66 24 64 27 63 31 Z"/><path fill="${f}" d="${c(36, 58.5, 4)} ${c(70, 58.5, 4)}"/>`,
  },
  stripe: {
    name: 'Night eyes, stripe',
    idea: 'The mask with the raccoon’s forehead stripe rising from the nose bridge: the one cut that says raccoon, not masquerade.',
    body: (f) => `<path fill-rule="evenodd" fill="${f}" d="M4 56 C14 41 32 38 44 45 L50 22 L56 45 C68 38 86 41 96 56 C90 72 72 78 60 70 L50 64 L40 70 C28 78 10 72 4 56 Z ${c(30, 57, 9)} ${c(70, 57, 9)}"/>`,
  },
  stripespot: {
    name: 'Night eyes, stripe and glance',
    idea: 'Stripe mask with pupils glancing up and right, spotting the find.',
    body: (f) => `<path fill-rule="evenodd" fill="${f}" d="M4 56 C14 41 32 38 44 45 L50 22 L56 45 C68 38 86 41 96 56 C90 72 72 78 60 70 L50 64 L40 70 C28 78 10 72 4 56 Z ${c(30, 57, 10)} ${c(70, 57, 10)}"/><path fill="${f}" d="${c(33.5, 54.5, 4.5)} ${c(73.5, 54.5, 4.5)}"/>`,
  },

};

const svg = (inner, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${bg ?? ''}${inner}</svg>`;
const tile = (color) => `<rect width="100" height="100" rx="22.5" fill="${color}"/>`;
// Glyph scaled to 72% inside an app tile (about 14% safe zone each side).
const onTile = (g, color, fg = '#fff') => svg(`<g transform="translate(14 14) scale(.72)">${g.body(fg)}</g>`, tile(color));

const out = join(here, 'glyphs');
mkdirSync(out, { recursive: true });
for (const [k, g] of Object.entries(glyphs)) {
  writeFileSync(join(out, `${k}.svg`), svg(g.body(INK)));
  writeFileSync(join(out, `${k}-tile.svg`), onTile(g, RED));
}

// Preview: per glyph, a row of crimson tile, black tile, plain ink, then 32 px and 16 px tiles enlarged.
const rows = [];
for (const g of Object.values(glyphs)) {
  const big = await Promise.all([onTile(g, RED), onTile(g, INK), svg(g.body(INK), '<rect width="100" height="100" fill="#fff"/>')]
    .map((s) => sharp(Buffer.from(s), { density: 300 }).resize(150, 150).png().toBuffer()));
  const small = await Promise.all([32, 16].map((n) => sharp(Buffer.from(onTile(g, RED)), { density: 300 }).resize(n, n).png().toBuffer()
    .then((b) => sharp(b).resize(150, 150, { kernel: 'nearest' }).png().toBuffer())));
  rows.push([...big, ...small]);
}
await sharp({ create: { width: 5 * 160 + 10, height: rows.length * 160 + 10, channels: 3, background: '#e8e6e1' } })
  .composite(rows.flatMap((r, y) => r.map((b, x) => ({ input: b, left: 10 + x * 160, top: 10 + y * 160 }))))
  .png().toFile(join(here, 'glyphs-preview.png'));
console.log('wrote', Object.keys(glyphs).length, 'glyphs and glyphs-preview.png');
