// Generates the logo exploration: candidate SVG masters and review.html (the test sheet).
// Run: node design/logo/build.mjs
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const wm = JSON.parse(readFileSync(join(here, 'wordmark-paths.json'), 'utf8'));
const RED = '#C8202F', INK = '#0A0A0A', PAPER = '#FFFFFF', WARM = '#FFFDF8';

// ---------- the raccoon badge (120 × 120 grid) ----------
const EARS = 'M16 56 C13 34 15 14 28 10 C38 7 50 15 58 24 Z M104 56 C107 34 105 14 92 10 C82 7 70 15 62 24 Z';
const EARS_SOLO = 'M24 56 C16 34 17 14 30 10 C41 8 49 18 52 34 Z M96 56 C104 34 103 14 90 10 C79 8 71 18 68 34 Z';
const MASK_NANO = 'M8 60 Q34 50 60 60 Q86 50 112 60 L112 90 Q86 96 60 88 Q34 96 8 90 Z';
const TUFTS = 'M14 60 L0 80 L20 90 Z M106 60 L120 80 L100 90 Z';
const BADGE = `<circle cx="60" cy="68" r="50"/><path d="${EARS}"/><path d="${TUFTS}"/>`;
const INNER_EARS = 'M26 38 C25 26 27 19 33 17 C40 16 46 21 50 26 Z M94 38 C95 26 93 19 87 17 C80 16 74 21 70 26 Z';
const FACE = 'M60 34 C78 34 91 44 95 58 L109 72 L95 77 C90 92 77 102 60 104 C43 102 30 92 25 77 L11 72 L25 58 C29 44 42 34 60 34 Z';
const MASK = 'M14 76 C16 62 32 55 47 61 L60 47 L73 61 C88 55 104 62 106 76 C98 86 86 88 75 82 L60 76 L45 82 C34 88 22 86 14 76 Z';
const MASK_MICRO = 'M13 76 C15 61 32 54 47 60 Q60 65 73 60 C88 54 105 61 107 76 C99 87 86 89 75 83 L60 77 L45 83 C34 89 21 87 13 76 Z';
const NOSE = 'M53 90 Q60 86 67 90 Q64 97 60 97 Q56 97 53 90 Z';
const NOSE_MICRO = 'M51 89 Q60 84 69 89 Q65 98 60 98 Q55 98 51 89 Z';

function face({ ink, paper, micro, nano, glance = true, nose = true }) {
  if (nano) return `<path d="${FACE}" fill="${paper}"/><path d="${MASK_NANO}" fill="${ink}" clip-path="url(#fc)"/>`
    + `<circle cx="39" cy="74" r="8.5" fill="${paper}"/><circle cx="81" cy="74" r="8.5" fill="${paper}"/>`
    + '';
  const r = micro ? 9 : 7.5, pr = micro ? 4.8 : 3.8, dx = glance ? (micro ? 2.4 : 2.6) : 0, dy = glance ? -1.8 : 0;
  return `<path d="${FACE}" fill="${paper}"/>`
    + (micro ? '' : `<path d="${INNER_EARS}" fill="${paper}"/>`)
    + `<path d="${micro ? MASK_MICRO : MASK}" fill="${ink}" clip-path="url(#fc)"/>`
    + `<circle cx="41" cy="71" r="${r}" fill="${paper}"/><circle cx="79" cy="71" r="${r}" fill="${paper}"/>`
    + `<circle cx="${41 + dx}" cy="${71 + dy}" r="${pr}" fill="${ink}"/><circle cx="${79 + dx}" cy="${71 + dy}" r="${pr}" fill="${ink}"/>`
    + (nose ? `<path d="${micro ? NOSE_MICRO : NOSE}" fill="${ink}"/>` : '');
}

const variants = {
  spotter: {
    name: 'A · The spotter',
    idea: 'The mascot reduced to its essentials: a crimson head badge, a bandit mask and eyes glancing up and to the right, as if it just spotted the find.',
    extra: () => '',
  },
  headphones: {
    name: 'B · Desk-side DJ',
    idea: 'The spotter wearing the mascot’s red-trim headphones, a hint of the tech and desk gear the site sells.',
    extra: ({ ink, micro }) => micro
      ? `<rect x="3" y="58" width="15" height="24" rx="6" fill="${ink}"/><rect x="102" y="58" width="15" height="24" rx="6" fill="${ink}"/>`
      : `<path d="M12 66 C12 38 32 22 60 22 C88 22 108 38 108 66" fill="none" stroke="${ink}" stroke-width="7"/>`
        + `<rect x="2" y="58" width="16" height="26" rx="6" fill="${ink}"/><rect x="102" y="58" width="16" height="26" rx="6" fill="${ink}"/>`
        + `<rect x="7" y="63" width="4" height="16" rx="2" fill="${RED}"/><rect x="109" y="63" width="4" height="16" rx="2" fill="${RED}"/>`,
  },
  box: {
    name: 'C · Find in the box',
    idea: 'The spotter peeking over the rim of a find box, its paws on the edge: the stash and the picks box in one mark.',
    noseless: true,
    extra: ({ ink, paper, micro }) => `<g clip-path="url(#disc)"><rect x="0" y="88" width="120" height="40" fill="${ink}"/>`
      + (micro ? '' : `<rect x="54" y="88" width="12" height="40" fill="${RED}"/>`) + `</g>`
      + `<ellipse cx="41" cy="89" rx="${micro ? 10 : 8}" ry="${micro ? 5.5 : 4.5}" fill="${paper}"/><ellipse cx="79" cy="89" rx="${micro ? 10 : 8}" ry="${micro ? 5.5 : 4.5}" fill="${paper}"/>`,
  },
};

// mode: colour | mono-black | mono-white (face-only, for dark one-colour use)
function symbol(key, { mode = 'colour', micro = false, nano = false, warm = false } = {}) {
  const v = variants[key];
  const paper = warm ? WARM : PAPER;
  let body;
  if (mode === 'mono-white') {
    body = `<mask id="m"><rect width="120" height="120" fill="#fff"/>${face({ ink: '#000', paper: '#fff', micro, nano, nose: !v.noseless }).replace(/<path d="M60 34[^>]*>/, '')}${micro || nano ? '' : `<path d="${INNER_EARS}" fill="#000"/>`}</mask>`
      + `<g mask="url(#m)" fill="${PAPER}"><path d="${EARS_SOLO}"/><path d="${FACE}"/></g>`;
  } else {
    const badge = mode === 'mono-black' ? INK : RED;
    if (mode === 'mono-black') {
      body = `<mask id="m"><rect width="120" height="120" fill="#fff"/><path d="${FACE}" fill="#000"/>${face({ ink: '#fff', paper: '#000', micro, nano, nose: !v.noseless }).replace(/<path d="M60 34[^>]*>/, '')}</mask>`
        + `<g fill="${INK}" mask="url(#m)">${BADGE}</g>`;
    } else {
      body = `<g fill="${badge}">${BADGE}</g>${face({ ink: INK, paper, micro, nano, nose: !v.noseless })}`;
    }
  }
  const extra = v.extra({ ink: mode === 'mono-white' ? PAPER : INK, paper: mode === 'mono-black' ? '#fff' : paper, micro: micro || nano });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><clipPath id="disc"><circle cx="60" cy="68" r="50"/></clipPath><clipPath id="fc"><path d="${FACE}"/></clipPath></defs>${body}${extra}</svg>`;
}

// Horizontal lockup: badge height 120, caps 80 tall, gap 34.
function lockup(key, theme) {
  const word = theme === 'dark' ? WARM : INK;
  const s = 80 / wm.capHeight, x = 154, w = Math.ceil(x + wm.end * s + 2);
  const sym = symbol(key, { warm: theme === 'dark' }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 120">${sym}`
    + `<g transform="translate(${x} 108) scale(${s.toFixed(4)})"><path d="${wm.raccoon}" fill="${word}"/><path d="${wm.hub}" fill="${RED}"/></g></svg>`;
}

function stacked(key, theme) {
  const word = theme === 'dark' ? WARM : INK;
  const s = 40 / wm.capHeight, ww = wm.end * s, w = Math.ceil(Math.max(ww, 120) + 8);
  const sym = symbol(key, { warm: theme === 'dark' }).replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 182"><g transform="translate(${(w - 120) / 2} 0)">${sym}</g>`
    + `<g transform="translate(${((w - ww) / 2).toFixed(2)} 178) scale(${s.toFixed(4)})"><path d="${wm.raccoon}" fill="${word}"/><path d="${wm.hub}" fill="${RED}"/></g></svg>`;
}

// ---------- write candidate masters ----------
const out = join(here, 'candidates');
mkdirSync(out, { recursive: true });
for (const key of Object.keys(variants)) {
  const files = {
    symbol: symbol(key), 'symbol-dark': symbol(key, { warm: true }), micro: symbol(key, { micro: true }), nano: symbol(key, { nano: true }),
    'mono-black': symbol(key, { mode: 'mono-black' }), 'mono-white': symbol(key, { mode: 'mono-white' }),
    'lockup-light': lockup(key, 'light'), 'lockup-dark': lockup(key, 'dark'), 'stacked-light': stacked(key, 'light'),
  };
  for (const [n, svg] of Object.entries(files)) writeFileSync(join(out, `${key}-${n}.svg`), svg);
}

// ---------- concept routes (rough thumbnails, 100 grid) ----------
const T = (b, vb = '0 0 100 100') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${b}</svg>`;
const routes = [
  ['Mask disc', 'A bandit mask cut into the hero’s crimson disc.', T(`<circle cx="50" cy="50" r="48" fill="${RED}"/><path d="M22 36 L27 12 L44 27Z M78 36 L73 12 L56 27Z" fill="${INK}"/><path d="M12 47 Q30 33 50 44 Q70 33 88 47 Q82 63 64 61 Q56 59 50 53 Q44 59 36 61 Q18 63 12 47Z" fill="${INK}"/><circle cx="35" cy="49" r="6" fill="#fff"/><circle cx="65" cy="49" r="6" fill="#fff"/>`), [4, 3, 5, 3, 5, 5, 3]],
  ['The spotter', 'Mascot head reduced to a badge; eyes glance at the find.', symbol('spotter'), [5, 4, 4, 5, 4, 5, 5]],
  ['Find in the box', 'Raccoon peeking over a find box.', symbol('box'), [5, 4, 3, 4, 3, 4, 5]],
  ['R lettermark', 'Bebas R with the mask across its bowl.', T(`<text x="50" y="88" text-anchor="middle" font-family="Bebas Neue" font-size="100" fill="${INK}">R</text><path d="M24 40 Q40 32 56 40 Q60 48 54 52 Q40 56 24 48Z" fill="${RED}"/><circle cx="36" cy="44" r="3.5" fill="#fff"/><circle cx="48" cy="44" r="3.5" fill="#fff"/>`), [3, 3, 4, 3, 4, 3, 2]],
  ['Mask wordmark', 'The two Os of RACCOON become the eyes.', T(`<path d="M2 24 Q22 2 50 15 Q78 2 98 24 Q84 47 64 40 L50 33 L36 40 Q16 47 2 24Z" fill="${RED}"/><circle cx="30" cy="23" r="11" fill="#fff"/><circle cx="70" cy="23" r="11" fill="#fff"/><circle cx="32" cy="22" r="4.6" fill="${INK}"/><circle cx="72" cy="22" r="4.6" fill="${INK}"/>`, '0 -26 100 100'), [4, 4, 3, 4, 2, 4, 4]],
  ['Desk-side DJ', 'The spotter in the mascot’s headphones.', symbol('headphones'), [5, 4, 3, 4, 3, 5, 4]],
  ['Ringed tail hub', 'Tail rings bent into a circle: the hub.', T(`<g fill="none" stroke-width="14"><path d="M50 10 A40 40 0 0 1 90 50" stroke="${INK}"/><path d="M90 50 A40 40 0 0 1 50 90" stroke="${RED}"/><path d="M50 90 A40 40 0 0 1 10 50" stroke="${INK}"/><path d="M10 50 A40 40 0 0 1 50 10" stroke="${RED}"/></g>`), [2, 2, 4, 2, 4, 3, 3]],
  ['Ear tab', 'App-icon tile with ears and a mask band.', T(`<path d="M14 30 L18 6 L39 22 L61 22 L82 6 L86 30 L86 82 Q86 92 76 92 L24 92 Q14 92 14 82Z" fill="${RED}"/><path d="M14 46 Q32 38 50 49 Q68 38 86 46 L86 63 Q68 70 56 62 L50 57 L44 62 Q32 70 14 63Z" fill="${INK}"/><circle cx="34" cy="53" r="6.5" fill="#fff"/><circle cx="66" cy="53" r="6.5" fill="#fff"/>`), [4, 3, 5, 4, 5, 4, 3]],
];
const CRIT = ['Appropriate', 'Distinctive', 'Simple', 'Memorable', 'Scalable', 'Consistent', 'Story'];

// ---------- clichés for the line-up ----------
const cliches = [
  T(`<path d="M20 34 H80 L74 88 H26Z" fill="${INK}"/><path d="M36 34 Q36 14 50 14 Q64 14 64 34" fill="none" stroke="${INK}" stroke-width="6"/>`),
  T(`<path d="M10 20 H24 L34 64 H78 L86 32 H30" fill="none" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/><circle cx="38" cy="80" r="7" fill="${INK}"/><circle cx="72" cy="80" r="7" fill="${INK}"/>`),
  T(`<path d="M50 6 L88 28 V72 L50 94 L12 72 V28Z" fill="${RED}"/><circle cx="50" cy="50" r="12" fill="#fff"/>`),
  T(`<path d="M14 14 H56 L90 48 L52 86 L14 48Z" fill="${INK}"/><circle cx="32" cy="32" r="7" fill="#fff"/>`),
  T(`<circle cx="50" cy="50" r="44" fill="${INK}"/><path d="M26 54 Q50 78 74 54" fill="none" stroke="${RED}" stroke-width="8" stroke-linecap="round"/>`),
];

// ---------- review sheet ----------
const b64 = (p) => readFileSync(join(here, p)).toString('base64');
const FONT = b64('../../node_modules/@fontsource/bebas-neue/files/bebas-neue-latin-400-normal.woff2');
const OLD = b64('old-logo-80.png');
const uri = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
const img = (svg, size, style = '') => `<img src="${uri(svg)}" width="${size}" height="${size}" alt="" style="${style}">`;
const wimg = (svg, h, style = '') => `<img src="${uri(svg)}" height="${h}" alt="" style="${style}">`;

const candidateBlock = (key) => {
  const v = variants[key];
  const sym = symbol(key), nano = symbol(key, { nano: true }), micro = symbol(key, { micro: true }), dark = symbol(key, { warm: true });
  return `<section class="cand"><h2>${v.name}</h2><p class="idea">${v.idea}</p>
  <div class="grid">
    <div class="cell light wide"><h3>Horizontal lockup</h3>${wimg(lockup(key, 'light'), 56)}</div>
    <div class="cell dark wide"><h3>Lockup on dark</h3>${wimg(lockup(key, 'dark'), 56)}</div>
    <div class="cell light"><h3>Stacked</h3>${wimg(stacked(key, 'light'), 120)}</div>
    <div class="cell light"><h3>1 · Nano 16, micro 24 / 32 / 48</h3><div class="row">${img(nano, 16)}${[24, 32, 48].map((s) => img(micro, s)).join('')}</div></div>
    <div class="cell dark"><h3>1 · On dark</h3><div class="row">${img(nano, 16)}${[24, 32, 48].map((s) => img(micro, s)).join('')}</div></div>
    <div class="cell light"><h3>2 · One colour black</h3>${img(symbol(key, { mode: 'mono-black' }), 88)}</div>
    <div class="cell dark"><h3>2 · One colour white</h3>${img(symbol(key, { mode: 'mono-white' }), 88)}</div>
    <div class="cell dark"><h3>3 · Full colour reversed</h3>${img(dark, 88)}</div>
    <div class="cell light"><h3>4 · Silhouette</h3>${img(sym, 88, 'filter:brightness(0)')}</div>
    <div class="cell light"><h3>5 · Blur 2.5px</h3>${img(sym, 88, 'filter:blur(2.5px)')}</div>
    <div class="cell light wide"><h3>6 · Wordmark alone</h3>${wimg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -72 ${wm.end + 2} 74"><path d="${wm.raccoon}" fill="${INK}"/><path d="${wm.hub}" fill="${RED}"/></svg>`, 32)}</div>
    <div class="cell light"><h3>7 · Line-up with clichés</h3><div class="row">${cliches.slice(0, 2).map((c) => img(c, 40)).join('')}${img(micro, 40)}${cliches.slice(2).map((c) => img(c, 40)).join('')}<img src="data:image/png;base64,${OLD}" height="40" alt="old logo" title="old logo"></div></div>
    <div class="cell light"><h3>8 · Browser tab</h3><div class="tab">${img(nano, 16)}<span>Raccoon Hub · Desk gear, daily tech</span></div></div>
    <div class="cell dark wide"><h3>8 · Nav bar</h3><div class="nav">${wimg(lockup(key, 'dark'), 32)}<span class="pill">Stash</span></div></div>
    <div class="cell light"><h3>8 · Avatar and app icon</h3><div class="row"><span class="avatar">${img(micro, 50)}</span><span class="app">${img(dark, 70)}</span><span class="app light-app">${img(sym, 70)}</span></div></div>
  </div></section>`;
};

const routesHtml = routes.map(([n, d, svg, sc]) => {
  const total = sc.reduce((a, b) => a + b, 0), cut = sc[0] <= 2 || sc[1] <= 2 || sc[2] <= 2;
  return `<div class="route${cut ? ' cut' : ''}">${img(svg, 84)}<b>${n}</b><span>${d}</span><table>${CRIT.map((c, i) => `<tr><td>${c}</td><td>${sc[i]}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td>${total}/35</td></tr></table></div>`;
}).join('');

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Raccoon Hub logo review</title>
<style>
@font-face{font-family:'Bebas Neue';src:url(data:font/woff2;base64,${FONT}) format('woff2')}
body{margin:0;padding:32px;font:14px/1.5 system-ui,sans-serif;background:#f4f3f0;color:${INK}}
h1{font:400 56px/1 'Bebas Neue',Impact,sans-serif;margin:0 0 4px;letter-spacing:.02em}h1 span{color:${RED}}
h2{font:400 34px/1 'Bebas Neue',Impact,sans-serif;margin:0 0 4px;letter-spacing:.02em}
h3{font-size:11px;letter-spacing:.2em;text-transform:uppercase;margin:0 0 10px;opacity:.65;font-weight:600}
.lede{max-width:760px;margin:0 0 28px}
.routes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:40px}
.route{background:#fff;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:4px}
.route.cut{opacity:.45}.route span{font-size:12px;opacity:.75}.route table{font-size:12px;margin-top:6px;border-collapse:collapse}
.route td{padding:1px 0}.route td+td{text-align:right}.tot td{border-top:1px solid #ddd;font-weight:700}
.cand{background:#fff;border-radius:22px;padding:22px;margin-bottom:24px}.idea{margin:0 0 16px;max-width:760px}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
.cell{border-radius:14px;padding:14px;min-height:120px}.light{background:#fff;border:1px solid #e6e4df}.dark{background:${INK};color:${WARM}}
.wide{grid-column:span 2}.cell img{max-width:100%}.row{display:flex;align-items:end;gap:12px;flex-wrap:wrap}
.tab{display:flex;align-items:center;gap:8px;background:#e9e8e4;border-radius:10px 10px 0 0;padding:8px 12px;font-size:12px;width:fit-content}
.nav{display:flex;align-items:center;justify-content:space-between}.pill{border:1px solid #fff5;border-radius:99px;padding:4px 12px;font-size:12px}
.avatar{width:64px;height:64px;border-radius:50%;background:${INK};display:grid;place-items:center;overflow:hidden}
.app{width:88px;height:88px;border-radius:22px;background:${INK};display:grid;place-items:center}.light-app{background:#fff;border:1px solid #e6e4df}
</style></head><body>
<h1>Raccoon <span>Hub</span> · logo review</h1>
<p class="lede">Made with the <code>logo-design</code> skill. Brief: <code>brief.md</code>. Eight routes were scored 1–5 on seven criteria; faded routes were dropped (2 or less on appropriate, distinctive or simple, or too weak overall). The top three were refined and run through the nine tests below.</p>
<div class="routes">${routesHtml}</div>
${Object.keys(variants).map(candidateBlock).join('')}
</body></html>`;
writeFileSync(join(here, 'review.html'), html);
console.log('wrote review.html and', Object.keys(variants).length * 9, 'candidate SVGs');
