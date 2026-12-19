// Renders the hero entrance (the OO eyes squeezed by the letters) as a filmstrip, using the site's own introFrame.
// Run: npx tsx design/logo/hero-entrance-filmstrip.mts → design/logo/hero-entrance-filmstrip.png
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { introFrame, INTRO_END } from '../../src/lib/heroLetters.ts';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
const out = fileURLToPath(new URL('./hero-entrance-filmstrip.png', import.meta.url));
const sx = 1.07, sy = 1.08; // px per wordmark unit, measured on a 1211 × 908 desktop hero

const frame = (t: number) => {
  const letters = introFrame(t, sx, sy).map(({ d, x, y, opacity }, i) =>
    `<path fill="${i >= 7 ? '#ee293a' : '#fffdf8'}" fill-rule="evenodd" opacity="${opacity}" transform="translate(${x} ${y})" d="${d}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(1050 * sx / 2)}" height="${Math.round(300 * sy / 2)}" viewBox="0 -30 1050 300" preserveAspectRatio="none">`
    + `<rect x="0" y="-30" width="1050" height="300" fill="#0A0A0A"/>${letters}`
    + `<text x="14" y="258" font-family="Segoe UI, Arial" font-size="30" fill="#9a9a9a">${t} ms</text></svg>`;
};

const times = [0, 180, 385, 670, 1020, 1150, 1300, INTRO_END];
const shots: Buffer[] = await Promise.all(times.map((t) => sharp(Buffer.from(frame(t))).png().toBuffer()));
const { width, height } = await sharp(shots[0]).metadata();
await sharp({ create: { width: width * 2 + 30, height: (height + 10) * 4 + 10, channels: 3, background: '#3a3a3a' } })
  .composite(shots.map((input, i) => ({ input, left: 10 + (i % 2) * (width + 10), top: 10 + Math.floor(i / 2) * (height + 10) })))
  .png().toFile(out);
console.log('wrote', out);
