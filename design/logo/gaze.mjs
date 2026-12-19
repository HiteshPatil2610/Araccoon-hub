// Round 6: make "Looking down at the finds" readable as a gaze.
// Problem: pupil Ø32u in a 44u window leaves 6u of travel, so the direction is ambiguous.
// Run: node design/logo/gaze.mjs → design/logo/gaze-preview.png
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../package.json'));
const sharp = require('sharp');

// Window: x side..100-side, top at lid, bottom curve radius (100-2·side)/2 ending 28u above the base.
function eyeD(side, lid) {
  const r = (100 - 2 * side) / 2, yc = 270 - 28 - r;
  return { eye: `M0 50A50 50 0 0 1 100 50V220a50 50 0 0 1 -100 0Z M${side} ${lid}H${100 - side}V${yc}a${r} ${r} 0 0 1 ${-2 * r} 0Z`, r, yc };
}
// pupils: [left eye cx, right eye cx, cy, r]; inward focus uses different cx per eye.
export const options = [
  { n: 'Now', d: 'Ø32 pupil in a 44 window', side: 28, lid: 112, p: [50, 50, 205, 16] },
  { n: 'A · Smaller pupil', d: 'Ø24 pupil, same window', side: 28, lid: 112, p: [50, 50, 206, 12] },
  { n: 'B · Wider window', d: '56 window, Ø26 pupil low in the curve', side: 22, lid: 112, p: [50, 50, 225, 13] },
  { n: 'C · Focus on a find', d: 'B, with both pupils turned inward', side: 22, lid: 112, p: [59, 41, 222, 13] },
  { n: 'D · Focus + lowered lid', d: 'C, with the lid dropped to 146', side: 22, lid: 146, p: [59, 41, 222, 13] },
  { n: 'E · Calm look down', d: 'B, with the lid dropped to 146', side: 22, lid: 146, p: [50, 50, 225, 13] },
  { n: 'F · Focus, heavy lid', d: 'D, with the lid at 172 and a Ø28 pupil', side: 22, lid: 172, p: [58, 42, 221, 14] },
  { n: 'G · Heavy lid, centred', d: 'Lid at 172, Ø30 pupil resting low', side: 22, lid: 172, p: [50, 50, 220, 15] },
];

const glyph = (o, fill) => {
  const { eye } = eyeD(o.side, o.lid), [l, rr, cy, r] = o.p;
  return `<path fill-rule="evenodd" fill="${fill}" d="${eye}"/><path fill-rule="evenodd" fill="${fill}" transform="translate(114 0)" d="${eye}"/>`
    + `<circle cx="${l}" cy="${cy}" r="${r}" fill="${fill}"/><circle cx="${114 + rr}" cy="${cy}" r="${r}" fill="${fill}"/>`;
};
// Tile at (x, y) of size s with the glyph at 80% height.
const tile = (o, x, y, s, dark) => {
  const gh = s * 0.8, k = gh / 270, gw = 214 * k;
  const bg = dark ? 'url(#dk)' : 'url(#lt)', fill = dark ? '#E8394A' : '#FFFFFF';
  return `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.225}" fill="${bg}"/>`
    + `<g transform="translate(${x + (s - gw) / 2} ${y + (s - gh) / 2}) scale(${k})">${glyph(o, fill)}</g>`;
};

// Clearance check (printed): how much room the pupil has, and that it stays inside the window.
for (const o of options) {
  const { r: wr, yc } = eyeD(o.side, o.lid), [l, , cy, r] = o.p;
  const inCurve = Math.hypot(l - 50, Math.max(0, cy - yc)) + r;
  console.log(o.n.padEnd(26), 'travel each side', (wr - r).toFixed(1) + 'u', ' clearance', (wr - inCurve).toFixed(1) + 'u', ' to lid', (cy - r - o.lid) + 'u');
}

const colW = 250, W = colW * options.length + 40, H = 470;
let body = '';
options.forEach((o, i) => {
  const x = 30 + i * colW;
  body += tile(o, x, 30, 190, false) + tile(o, x, 232, 90, true) + tile(o, x + 100, 232, 48, false) + tile(o, x + 158, 232, 32, false);
  body += `<text x="${x}" y="358" font-family="Segoe UI, Arial" font-size="17" font-weight="700" fill="#0A0A0A">${o.n}</text>`
    + `<text x="${x}" y="382" font-family="Segoe UI, Arial" font-size="14" fill="#5E5E5E">${o.d}</text>`;
});
const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs>`
  + `<linearGradient id="lt" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#E8394A"/><stop offset=".55" stop-color="#B51A29"/><stop offset="1" stop-color="#650A13"/></linearGradient>`
  + `<linearGradient id="dk" x1="0" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#2E2E2E"/><stop offset=".55" stop-color="#111"/><stop offset="1" stop-color="#000"/></linearGradient></defs>`
  + `<rect width="${W}" height="${H}" fill="#F4F3F0"/>${body}</svg>`;
writeFileSync(join(here, 'gaze-sheet.svg'), sheet);
await sharp(Buffer.from(sheet), { density: 110 }).png().toFile(join(here, 'gaze-preview.png'));
