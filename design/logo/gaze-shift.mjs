// Round 7: the owner's idea. The whole inner O (socket) shifts toward the gaze,
// thinning the wall on that side to 2 : 4 (owner's sketch, 19 Dec 2026). Works in x and y.
// Run: node design/logo/gaze-shift.mjs → design/logo/gaze-shift-preview.png
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../package.json'));
const sharp = require('sharp');

// Base geometry = the final logo: eye 100 × 270, side/bottom walls 28, window 44 (R22), lid 112, gap 14.
// Lid at the owner's marking: the vertical middle of the eye (135u) for level gazes.
export const B = { h: 270, wall: 28, win: 44, lid: 135, gap: 14, pupilR: 12, lidFollow: 12 };
const SHIFT = (2 * B.wall) / 6; // 9.33u: walls go 28/28 → 18.67/37.33 = 2 : 4 at full gaze

// One eye. gx, gy in [-1, 1] (right / down positive). Returns path data in eye-local units.
export function eye(gx, gy, g = B) {
  const r = g.win / 2, sx = gx * SHIFT, sy = gy * SHIFT;
  const x0 = g.wall + sx, x1 = x0 + g.win, yb = g.h - g.wall + sy, yc = yb - r;
  const lid = g.lid + sy + gy * g.lidFollow;
  const window = `M${x0} ${lid}H${x1}V${yc}a${r} ${r} 0 0 1 ${-2 * r} 0Z`;
  const outer = `M0 50A50 50 0 0 1 100 50V${g.h - 50}a50 50 0 0 1 -100 0Z`;
  // Pupil: moves toward the gaze inside the window, kept 3u from every edge.
  const pr = g.pupilR, cx0 = (x0 + x1) / 2, travelX = r - pr - 3;
  const top = lid + pr + 3, bottom = yc + (r - pr - 3);
  const t = Math.max(0, gy); // level and up: pupil at eye level, just under the lid; down: drops to the bottom
  let px = cx0 + gx * travelX, py = top + (bottom - top) * t;
  if (py > yc) { // inside the bottom curve: keep the pupil inside the arc
    const dx = px - cx0, dy = py - yc, d = Math.hypot(dx, dy), max = r - pr - 3;
    if (d > max) { px = cx0 + dx * max / d; py = yc + dy * max / d; }
  }
  return { d: `${outer} ${window}`, pupil: [px, py, pr] };
}

// The pair. converge > 0 turns both eyes inward (left eye looks right, right eye looks left).
export function pair(gx, gy, fill, converge = 0) {
  const L = eye(Math.max(-1, Math.min(1, gx + converge)), gy), R = eye(Math.max(-1, Math.min(1, gx - converge)), gy), o = 100 + B.gap;
  const c = ([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  return `<path fill-rule="evenodd" fill="${fill}" d="${L.d}"/><path fill-rule="evenodd" fill="${fill}" transform="translate(${o} 0)" d="${R.d}"/>`
    + `<path fill="${fill}" d="${c(L.pupil)}"/><path fill="${fill}" transform="translate(${o} 0)" d="${c(R.pupil)}"/>`;
}

const tile = (inner, x, y, s, dark) => {
  const gh = s * 0.8, k = gh / B.h, gw = (200 + B.gap) * k;
  return `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.225}" fill="${dark ? 'url(#dk)' : 'url(#lt)'}"/>`
    + `<g transform="translate(${x + (s - gw) / 2} ${y + (s - gh) / 2}) scale(${k})">${inner(dark ? '#E8394A' : '#FFFFFF')}</g>`;
};
const label = (x, y, t, size = 15, w = 600, fill = '#0A0A0A') => `<text x="${x}" y="${y}" font-family="Segoe UI, Arial" font-size="${size}" font-weight="${w}" fill="${fill}" text-anchor="middle">${t}</text>`;

// 3 × 3 gaze grid
const dirs = [[-1, -1, 'Up left'], [0, -1, 'Up'], [1, -1, 'Up right'], [-1, 0, 'Left'], [0, 0, 'Straight'], [1, 0, 'Right'], [-1, 1, 'Down left'], [0, 1, 'Down'], [1, 1, 'Down right']];
let body = '';
const S = 150, G = 30, X0 = 40, Y0 = 70;
dirs.forEach(([gx, gy, n], i) => {
  const x = X0 + (i % 3) * (S + G), y = Y0 + Math.floor(i / 3) * (S + G + 22);
  body += tile((f) => pair(gx, gy, f), x, y, S, false) + label(x + S / 2, y + S + 18, n, 13, 500, '#5E5E5E');
});
// The default: looking down at the finds (down + inward)
const FX = X0 + 3 * (S + G) + 50;
body += label(FX + 150, Y0 - 20, 'Default: looking right', 17, 700);
body += tile((f) => pair(1, 0, f), FX, Y0, 300, false);
body += tile((f) => pair(1, 0, f), FX, Y0 + 320, 120, true) + tile((f) => pair(1, 0, f), FX + 136, Y0 + 320, 64, false) + tile((f) => pair(1, 0, f), FX + 216, Y0 + 320, 32, false);
body += label(FX + 150, Y0 + 470, 'Walls 37.33 : 18.67, lid at the marking, pupils at eye level', 13, 400, '#5E5E5E');
body += label(X0 + (3 * S + 2 * G) / 2, Y0 - 20, 'Gaze system: the inner O shifts 2 : 4 toward the gaze', 17, 700);

const W = FX + 340, H = Y0 + 3 * (S + G + 22) + 10;
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>`
  + `<linearGradient id="lt" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#E8394A"/><stop offset=".55" stop-color="#B51A29"/><stop offset="1" stop-color="#650A13"/></linearGradient>`
  + `<linearGradient id="dk" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#2E2E2E"/><stop offset=".55" stop-color="#111"/><stop offset="1" stop-color="#000"/></linearGradient></defs>`
  + `<rect width="${W}" height="${H}" fill="#F4F3F0"/>${body}</svg>`;
writeFileSync(join(here, 'gaze-shift-sheet.svg'), sheet);
await sharp(Buffer.from(sheet), { density: 110 }).png().toFile(join(here, 'gaze-shift-preview.png'));
console.log('walls at full gaze:', (B.wall - SHIFT).toFixed(2), ':', (B.wall + SHIFT).toFixed(2));
