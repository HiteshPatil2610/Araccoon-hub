// FINAL Raccoon Hub logo: eyelid eyes with the gaze system, looking right (chosen 19 December 2026).
// One source for the geometry, the SVG masters, every PNG export and the spec drawing.
// Run: node design/logo/final.mjs → design/logo/final/{svg,png}/… and design/logo/spec/…
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../package.json'));
const sharp = require('sharp');
const INK = '#0A0A0A', CRIMSON = '#C8202F', WHITE = '#FFFFFF';
const c = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

// ---------- geometry (u: one eye is 100u wide) ----------
// Gaze system (owner's design, 19 Dec 2026): the whole socket (inner O) shifts toward the gaze, thinning
// the wall on that side to 2 : 4. For level gazes the lid sits at the eye's middle (the owner's marking)
// and the pupils rest at eye level just under it. The logo's default gaze is RIGHT.
export const F = {
  standard: { h: 270, wall: 28, win: 44, lid: 135, gap: 14, pupilR: 12, lidFollow: 12, gaze: [1, 0], tileScale: 0.8 },
  // Redrawn for 24 px and below: thinner walls, wider window, bigger pupil, slightly larger in the tile.
  nano: { h: 270, wall: 22, win: 56, lid: 135, gap: 16, pupilR: 15, lidFollow: 12, gaze: [1, 0], tileScale: 0.88 },
  tile: { radius: 22.5 },
};
// Resolve a spec + gaze (gx, gy in [-1, 1], right/down positive) into concrete eye geometry.
export function resolve(spec, [gx, gy] = spec.gaze) {
  const r = spec.win / 2, shift = (2 * spec.wall) / 6, sx = gx * shift, sy = gy * shift;
  const x0 = spec.wall + sx, x1 = x0 + spec.win, yb = spec.h - spec.wall + sy, yc = yb - r;
  const lid = spec.lid + sy + gy * spec.lidFollow;
  const pr = spec.pupilR, cx0 = (x0 + x1) / 2, travel = r - pr - 3;
  const top = lid + pr + 3, bottom = yc + travel;
  let px = cx0 + gx * travel, py = top + (bottom - top) * Math.max(0, gy);
  if (py > yc) { const dx = px - cx0, dy = py - yc, d = Math.hypot(dx, dy); if (d > travel) { px = cx0 + dx * travel / d; py = yc + dy * travel / d; } }
  return { ...spec, shift, x0, x1, r, yb, yc, lid, wallL: x0, wallR: 100 - x1, bottom: spec.h - yb, pupil: { cx: px, cy: py, r: pr } };
}
const windowPath = (g) => `M${g.x0} ${g.lid}H${g.x1}V${g.yc}a${g.r} ${g.r} 0 0 1 ${-2 * g.r} 0Z`;
const eyePath = (g) => `M0 50A50 50 0 0 1 100 50V${g.h - 50}a50 50 0 0 1 -100 0Z ${windowPath(g)}`;

// The glyph in a 100 × 100 box (fits the taller side), one fill for eyes and pupils.
function glyph(g, fill) {
  const w = 200 + g.gap, s = 100 / Math.max(g.h, w), dx = 100 + g.gap, p = g.pupil;
  return `<g transform="translate(${((100 - w * s) / 2).toFixed(3)} ${((100 - g.h * s) / 2).toFixed(3)}) scale(${s.toFixed(5)})" fill="${fill}">`
    + `<path fill-rule="evenodd" d="${eyePath(g)}"/><path fill-rule="evenodd" transform="translate(${dx} 0)" d="${eyePath(g)}"/>`
    + `<path d="${c(p.cx, p.cy, p.r)} ${c(dx + p.cx, p.cy, p.r)}"/></g>`;
}

// ---------- renderers ----------
const themes = {
  light: { tile: ['#E8394A', '#B51A29', '#650A13'], hi: 0.30, glyph: ['#FFFFFF', '#F1E3E4'] },
  dark: { tile: ['#2E2E2E', '#111111', '#000000'], hi: 0.14, glyph: ['#F0404E', '#A3121F'] },
};
// square: full-bleed artwork with no corners or rim (iOS masks it itself; Android maskable).
function icon(theme, { nano = false, square = false, scale } = {}) {
  const t = themes[theme], g = resolve(nano ? F.nano : F.standard), sc = scale ?? g.tileScale, rx = square ? 0 : F.tile.radius;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs>`
    + `<linearGradient id="tg" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${t.tile[0]}"/><stop offset=".55" stop-color="${t.tile[1]}"/><stop offset="1" stop-color="${t.tile[2]}"/></linearGradient>`
    + `<radialGradient id="hl" cx=".3" cy="0" r=".9"><stop offset="0" stop-color="#fff" stop-opacity="${t.hi}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`
    + `<linearGradient id="gg" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="90"><stop offset="0" stop-color="${t.glyph[0]}"/><stop offset="1" stop-color="${t.glyph[1]}"/></linearGradient>`
    + `<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.4"/><feOffset dy="2.6"/><feComponentTransfer><feFuncA type="linear" slope=".38"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
    + `<rect width="100" height="100" rx="${rx}" fill="url(#tg)"/><rect width="100" height="100" rx="${rx}" fill="url(#hl)"/>`
    + (square ? '' : `<rect x=".5" y=".5" width="99" height="99" rx="22" fill="none" stroke="#fff" stroke-opacity=".12"/>`)
    + `<g filter="url(#sh)"><g transform="translate(${50 - 50 * sc} ${50 - 50 * sc}) scale(${sc})">${glyph(g, 'url(#gg)')}</g></g></svg>`;
}
// Flat: no effects. With a tile colour it is the flat app icon; without, the bare mark.
function flat(fill, tile) {
  const g = resolve(F.standard), sc = g.tileScale;
  return tile
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${F.tile.radius}" fill="${tile}"/><g transform="translate(${50 - 50 * sc} ${50 - 50 * sc}) scale(${sc})">${glyph(g, fill)}</g></svg>`
    : (() => { const w = 200 + g.gap; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${g.h}"><g transform="scale(${(Math.max(g.h, w) / 100).toFixed(4)}) translate(${(-(100 - w * 100 / Math.max(g.h, w)) / 2).toFixed(3)} 0)">${glyph(g, fill)}</g></svg>`; })();
}

// ---------- exports ----------
const svgDir = join(here, 'final', 'svg'), pngDir = join(here, 'final', 'png');
mkdirSync(svgDir, { recursive: true }); mkdirSync(pngDir, { recursive: true });
const svgs = {
  'icon-light': icon('light'), 'icon-dark': icon('dark'),
  'icon-light-nano': icon('light', { nano: true }), 'icon-dark-nano': icon('dark', { nano: true }),
  'icon-flat-crimson': flat(WHITE, CRIMSON), 'icon-flat-black': flat(CRIMSON, INK),
  'mark-ink': flat(INK), 'mark-white': flat(WHITE), 'mark-crimson': flat(CRIMSON),
};
for (const [n, s] of Object.entries(svgs)) writeFileSync(join(svgDir, `${n}.svg`), s);

const png = (svg, size, file) => sharp(Buffer.from(svg), { density: Math.max(72, size * 0.75) }).resize(size, size).png().toFile(join(pngDir, file));
const jobs = [];
for (const s of [16, 24]) jobs.push(png(icon('light', { nano: true }), s, `icon-light-${s}.png`), png(icon('dark', { nano: true }), s, `icon-dark-${s}.png`));
for (const s of [32, 48, 64, 180, 192, 512, 1024]) jobs.push(png(icon('light'), s, `icon-light-${s}.png`));
for (const s of [32, 48, 180, 512, 1024]) jobs.push(png(icon('dark'), s, `icon-dark-${s}.png`));
jobs.push(png(icon('light', { square: true }), 1024, 'icon-ios-1024.png'));
// Android maskable: the safe zone is a centred circle of 80% diameter, so the glyph shrinks to 60%.
jobs.push(png(icon('light', { square: true, scale: 0.6 }), 512, 'icon-maskable-512.png'));
await Promise.all(jobs);

// ---------- spec: pixel table ----------
const f2 = (n) => Math.round(n * 100) / 100;
const sizes = [1024, 512, 192, 180, 64, 48, 32, 24, 16].map((S) => {
  const nano = S <= 24, g = resolve(nano ? F.nano : F.standard), u = (S * g.tileScale) / g.h;
  return {
    size: S, drawing: nano ? 'nano' : 'standard', cornerRadius: f2(S * F.tile.radius / 100), unit: f2(u),
    glyphHeight: f2(g.h * u), glyphWidth: f2((200 + g.gap) * u), marginTopBottom: f2((S - g.h * u) / 2), marginSides: f2((S - (200 + g.gap) * u) / 2),
    wallLeft: f2(g.wallL * u), wallRight: f2(g.wallR * u), window: f2(g.win * u), gap: f2(g.gap * u), pupilDiameter: f2(2 * g.pupil.r * u),
  };
});
const specDir = join(here, 'spec');
mkdirSync(specDir, { recursive: true });
writeFileSync(join(specDir, 'sizes.json'), JSON.stringify({ geometry: F, sizes }, null, 2));

// ---------- spec: construction drawing ----------
const K = 1.4, OX = 150, OY = 150, RED = '#C8202F', DIM = '#5E5E5E';
const X = (u) => OX + u * K, Y = (u) => OY + u * K;
const txt = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-family="Segoe UI, Arial, sans-serif" font-size="${o.size ?? 12.5}" fill="${o.fill ?? DIM}" text-anchor="${o.anchor ?? 'middle'}"${o.weight ? ` font-weight="${o.weight}"` : ''}${o.rotate ? ` transform="rotate(${o.rotate} ${x} ${y})"` : ''}>${s}</text>`;
const line = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${DIM}" stroke-width="1"/>`;
const tk = (x, y, h) => h ? line(x, y - 5, x, y + 5) : line(x - 5, y, x + 5, y);
const hd = (u1, u2, y, l, below = false) => line(X(u1), y, X(u2), y) + tk(X(u1), y, true) + tk(X(u2), y, true) + (l ? txt((X(u1) + X(u2)) / 2, y + (below ? 15 : -6), l) : '');
const vd = (v1, v2, x, l, left = true) => line(x, Y(v1), x, Y(v2)) + tk(x, Y(v1), false) + tk(x, Y(v2), false)
  + (left ? txt(x - 8, (Y(v1) + Y(v2)) / 2, l, { rotate: -90 }) : txt(x + 8, (Y(v1) + Y(v2)) / 2 + 4, l, { anchor: 'start' }));
const g = resolve(F.standard), dx = 100 + g.gap, W2 = 200 + g.gap;
const draw = `<g transform="translate(${OX} ${OY}) scale(${K})">`
  + `<g fill="#E9E7E3" stroke="${INK}" stroke-width="${1 / K}" fill-rule="evenodd"><path d="${eyePath(g)}"/><path transform="translate(${dx} 0)" d="${eyePath(g)}"/></g>`
  + `<g fill="#E9E7E3" stroke="${INK}" stroke-width="${1 / K}"><circle cx="${g.pupil.cx}" cy="${g.pupil.cy}" r="${g.pupil.r}"/><circle cx="${dx + g.pupil.cx}" cy="${g.pupil.cy}" r="${g.pupil.r}"/></g>`
  + `<g fill="none" stroke="${RED}" stroke-width="${0.8 / K}" stroke-dasharray="${3 / K} ${3 / K}"><circle cx="50" cy="50" r="50"/><circle cx="50" cy="${g.h - 50}" r="50"/><circle cx="${(g.x0 + g.x1) / 2}" cy="${g.yc}" r="${g.r}"/></g>`
  + `<g stroke="${DIM}" stroke-width="${0.6 / K}" stroke-dasharray="${2 / K} ${3 / K}"><line x1="-12" y1="${g.lid}" x2="${W2 + 12}" y2="${g.lid}"/><line x1="50" y1="-12" x2="50" y2="${g.h + 12}"/><line x1="${dx + 50}" y1="-12" x2="${dx + 50}" y2="${g.h + 12}"/></g></g>`;
const panelA = draw
  + hd(0, W2, Y(0) - 46, `Overall width ${W2}u`) + hd(0, 100, Y(0) - 22, 'Eye width 100u') + hd(100, dx, Y(0) - 22, '') + txt(X(dx) + 4, Y(0) - 28, `gap ${g.gap}u`, { anchor: 'start' })
  + vd(0, g.h, X(0) - 52, `Height ${g.h}u`) + vd(50, g.h - 50, X(0) - 18, `Straight ${g.h - 100}u`)
  + hd(0, g.x0, Y(178), `${f2(g.wallL)}u`, true) + hd(g.x1, 100, Y(178), `${f2(g.wallR)}u`, true) + hd(g.x0, g.x1, Y(200), '', true) + txt(X((g.x0 + g.x1) / 2), Y(200) + 15, `window ${g.win}u`, { fill: INK })
  + vd(0, g.lid, X(W2) + 14, `lid line ${g.lid}u (the eye's middle)`, false) + vd(g.lid, g.yb, X(W2) + 14, `window height ${g.yb - g.lid}u`, false) + vd(g.yb, g.h, X(W2) + 14, `bottom wall ${g.bottom}u`, false)
  + txt(X(0), Y(g.h) + 28, `Outer ends R50u · window bottom R${g.r}u · lid edge straight`, { anchor: 'start', fill: RED })
  + txt(X(0), Y(g.h) + 46, `Socket shifted ${f2(g.shift)}u right: walls ${f2(g.wallL)} : ${f2(g.wallR)} (4 : 2)`, { anchor: 'start', fill: RED })
  + txt(X(0), Y(g.h) + 64, `Pupil Ø${2 * g.pupil.r}u (R${g.pupil.r}) at (${f2(g.pupil.cx)}, ${f2(g.pupil.cy)}) in each eye: at eye level, looking right`, { anchor: 'start', fill: INK })
  + txt(X(0), Y(g.h) + 82, `Pupil clearance: 3u to the lid, 3u to the right wall, ${f2(g.pupil.cx - g.pupil.r - g.x0)}u to the left. Pitch eye to eye: ${dx}u`, { anchor: 'start', fill: INK });
const TX = 720, TY = 150, TK = 3, sc = g.tileScale, gh = 100 * sc, gw = W2 * (gh / g.h), gx = (100 - gw) / 2, gy = (100 - gh) / 2;
const tx = (u) => TX + u * TK, ty = (u) => TY + u * TK;
const thd = (u1, u2, y, l, below) => line(tx(u1), y, tx(u2), y) + tk(tx(u1), y, true) + tk(tx(u2), y, true) + txt((tx(u1) + tx(u2)) / 2, y + (below ? 15 : -6), l);
const tvd = (v1, v2, x, l) => line(x, ty(v1), x, ty(v2)) + tk(x, ty(v1), false) + tk(x, ty(v2), false) + txt(x + 8, (ty(v1) + ty(v2)) / 2 + 4, l, { anchor: 'start' });
const panelB = `<rect x="${tx(0)}" y="${ty(0)}" width="${100 * TK}" height="${100 * TK}" rx="${F.tile.radius * TK}" fill="${RED}"/>`
  + `<rect x="${tx(gx)}" y="${ty(gy)}" width="${gw * TK}" height="${gh * TK}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-dasharray="4 3"/>`
  + `<g transform="translate(${tx(0)} ${ty(0)}) scale(${TK})"><g transform="translate(${50 - 50 * sc} ${50 - 50 * sc}) scale(${sc})">${glyph(g, WHITE)}</g></g>`
  + thd(0, 100, ty(0) - 22, 'Tile 100 × 100 (= 1024 px)')
  + tvd(0, gy, tx(100) + 12, `top ${f2(gy)}`) + tvd(gy, 100 - gy, tx(100) + 12, `glyph ${f2(gh)}`) + tvd(100 - gy, 100, tx(100) + 12, `bottom ${f2(gy)}`)
  + thd(0, gx, ty(100) + 20, `side ${f2(gx)}`, true) + thd(gx, 100 - gx, ty(100) + 20, `glyph ${f2(gw)}`, true) + thd(100 - gx, 100, ty(100) + 20, `side ${f2(gx)}`, true)
  + txt(tx(0), ty(100) + 58, `Corner radius R${F.tile.radius} (22.5% of the tile)`, { anchor: 'start', fill: RED })
  + txt(tx(0), ty(100) + 76, `Glyph = 80% of tile height, centred; 1u = ${f2(gh / g.h * 100) / 100} tile units`, { anchor: 'start', fill: INK })
  + txt(tx(0), ty(100) + 94, '≤24 px: nano drawing at 88% (walls 29.33 : 14.67, window 56u, lid 135u, pupil R15)', { anchor: 'start', fill: INK });
const SW = 1200, SH = 760;
const spec = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SW} ${SH}" width="${SW}" height="${SH}"><rect width="${SW}" height="${SH}" fill="#FAFAF8"/>`
  + txt(24, 34, 'RACCOON HUB · FINAL LOGO · EYES LOOKING RIGHT · CONSTRUCTION', { anchor: 'start', size: 15, fill: INK, weight: 700 })
  + txt(24, 54, 'Units: u, where one eye is 100u wide. Source of truth: design/logo/final.mjs', { anchor: 'start', size: 12 })
  + panelA + panelB + '</svg>';
writeFileSync(join(specDir, 'construction.svg'), spec);
await sharp(Buffer.from(spec), { density: 144 }).png().toFile(join(specDir, 'construction.png'));

// ---------- review sheet ----------
const r = (svg, n, bg) => sharp(Buffer.from(svg), { density: 400 }).resize(n, n).flatten(bg ? { background: bg } : undefined).png().toBuffer();
const up = (b) => sharp(b).resize(160, 160, { kernel: 'nearest' }).png().toBuffer();
const tiles = await Promise.all([
  r(svgs['icon-light'], 160), r(svgs['icon-dark'], 160), r(svgs['icon-flat-crimson'], 160), r(svgs['icon-flat-black'], 160),
  r(icon('light', { square: true }), 160), r(icon('light', { square: true, scale: .6 }), 160),
  r(svgs['icon-light'], 32).then(up), r(svgs['icon-light-nano'], 16).then(up), r(svgs['icon-dark-nano'], 16).then(up),
  sharp(Buffer.from(svgs['mark-ink']), { density: 300 }).resize(160, 160, { fit: 'contain', background: '#fff' }).flatten({ background: '#fff' }).png().toBuffer(),
]);
await sharp({ create: { width: 5 * 175 + 15, height: 2 * 175 + 15, channels: 3, background: '#ECEAE6' } })
  .composite(tiles.map((b, i) => ({ input: b, left: 15 + (i % 5) * 175, top: 15 + Math.floor(i / 5) * 175 })))
  .png().toFile(join(here, 'final', 'final-preview.png'));
console.table(sizes);
