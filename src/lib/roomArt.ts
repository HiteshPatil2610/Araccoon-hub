import { typeOf } from '../../shared/shelves';
import type { Setup, SetupSlot } from '../../shared/setups';
import type { PublicProduct } from '../../shared/types';

// Original drawings in the Cine Daily palette: one for each product type and one scene for each themed setup.
// They stand in for a kind of thing, never for a product photo. Every string is built from the constants
// here, so the markup never contains catalog text.

const K = '#141414', K2 = '#262626', K3 = '#3A3A3A', G = '#8C8C8C', L = '#DADADA', W = '#EDEDED', R = '#C8202F';
const shade = (cx: number, cy: number, rx: number) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.09}" fill="#000" opacity=".12"/>`;

function keyboard({ w = 176, rows = 5, cols = 14, body = K, key = K3, accent = [] as string[], pad = 0 } = {}) {
  const x0 = (200 - w) / 2, gap = 1.6, m = 6, u = (w - m * 2 - pad) / cols, h = rows * u + m * 2, y0 = 100 - h / 2;
  let s = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" rx="6" fill="${body}"/>`;
  for (let r = 0; r < rows; r++) {
    const widths = r === rows - 1 ? [1.25, 1.25, 1.25, cols - 7.75, 1, 1, 1, 1] : [1 + r * 0.25, ...Array<number>(cols - 3).fill(1), 2 - r * 0.25];
    let x = x0 + m;
    widths.forEach((k, i) => {
      s += `<rect x="${x.toFixed(1)}" y="${(y0 + m + r * u).toFixed(1)}" width="${(k * u - gap).toFixed(1)}" height="${(u - gap).toFixed(1)}" rx="2" fill="${accent.includes(`${r}:${i}`) ? R : key}"/>`;
      x += k * u;
    });
    if (pad) for (let c = 0; c < 3; c++) s += `<rect x="${(x0 + w - m - pad + 6 + c * u).toFixed(1)}" y="${(y0 + m + r * u).toFixed(1)}" width="${(u - gap).toFixed(1)}" height="${(u - gap).toFixed(1)}" rx="2" fill="${key}"/>`;
  }
  return s;
}

const mouse = ({ body = K, line = K3, wheel = G, slim = 1, side = false } = {}) => `${shade(100, 170, 44)}
  <g transform="translate(100 0) scale(${slim} 1) translate(-100 0)">
    <path d="M100 30c30 0 43 28 43 72 0 40-14 68-43 68s-43-28-43-68c0-44 13-72 43-72Z" fill="${body}"/>
    <path d="M100 31v56M58 96c22-10 62-10 84 0" fill="none" stroke="${line}" stroke-width="2"/>
    <rect x="95" y="46" width="10" height="25" rx="5" fill="${wheel}"/>
    ${side ? `<path d="M59 104c2 12 3 20 7 29" fill="none" stroke="${R}" stroke-width="4" stroke-linecap="round"/>` : ''}
    <path d="M112 42c14 8 20 28 21 48" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".14"/></g>`;

const headphones = ({ cup = K, pad = K3, band = K, big = true, wire = false, accent = false, ground = true } = {}) => {
  const cw = big ? 34 : 26, ch = big ? 66 : 46, y = big ? 98 : 106;
  return `${ground ? shade(100, 176, 58) : ''}<path d="M46 118C40 20 160 20 154 118" fill="none" stroke="${band}" stroke-width="${big ? 13 : 7}" stroke-linecap="round"/>
    ${big ? `<path d="M66 60c18-20 50-20 68 0" fill="none" stroke="${pad}" stroke-width="5" stroke-linecap="round"/>` : ''}
    <rect x="${50 - cw / 2}" y="${y}" width="${cw}" height="${ch}" rx="${cw / 2}" fill="${cup}"/><rect x="${150 - cw / 2}" y="${y}" width="${cw}" height="${ch}" rx="${cw / 2}" fill="${cup}"/>
    <rect x="${50 + cw / 2 - 5}" y="${y + 6}" width="12" height="${ch - 12}" rx="6" fill="${pad}"/><rect x="${150 - cw / 2 - 7}" y="${y + 6}" width="12" height="${ch - 12}" rx="6" fill="${pad}"/>
    ${accent ? `<circle cx="46" cy="${y + ch / 2}" r="5" fill="${R}"/><circle cx="154" cy="${y + ch / 2}" r="5" fill="${R}"/>` : ''}
    ${wire ? `<path d="M50 ${y + ch}c0 26 34 6 40 26" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round"/>` : ''}`;
};

const plant = () => `${shade(100, 178, 46)}<path d="M100 92c-6-34-26-46-40-46 0 22 14 42 40 46ZM100 92c6-38 26-52 42-52 0 26-16 46-42 52ZM100 94c-4-30-2-52 2-66 10 16 10 44-2 66Z" fill="${K2}"/>
  <path d="M100 92c-14-16-32-20-46-18 8 14 26 22 46 18Zm0 0c14-14 34-16 48-12-8 14-28 18-48 12Z" fill="${K3}"/>
  <path d="M70 94h60l-8 42a8 8 0 0 1-8 6H86a8 8 0 0 1-8-6Z" fill="${R}"/><rect x="66" y="88" width="68" height="11" rx="4" fill="#A81A28"/>
  <path d="M78 152h44M84 158h32" stroke="${L}" stroke-width="3" stroke-linecap="round"/><rect x="58" y="164" width="84" height="13" rx="6.5" fill="${K}"/>`;

const lamp = () => `${shade(100, 172, 52)}<circle cx="100" cy="96" r="62" fill="${W}" stroke="${L}" stroke-width="3"/>
  <path d="M42 118a62 62 0 0 0 116 0Z" fill="${R}"/><path d="M62 118a38 38 0 0 1 76 0Z" fill="${R}"/><path d="M42 118h116" stroke="#fff" stroke-width="3"/>
  <path d="M100 62v10M69 75l7 7M131 75l-7 7" stroke="${G}" stroke-width="4" stroke-linecap="round"/><rect x="66" y="156" width="68" height="14" rx="7" fill="${K}"/>`;

const tray = () => `<rect x="14" y="52" width="172" height="15" rx="4" fill="${K}"/><path d="M40 67v18M160 67v18" stroke="${G}" stroke-width="6"/>
  <path d="M30 86h140l-10 48H40Z" fill="${W}" stroke="${K}" stroke-width="5" stroke-linejoin="round"/><path d="M54 88l5 44M78 88l2 44M100 88v44M122 88l-2 44M146 88l-5 44M35 110h130" stroke="${K}" stroke-width="2.5"/>
  <path d="M62 86c0-20 24 0 24 18s30 14 30-6 26-12 26 8" fill="none" stroke="${R}" stroke-width="6" stroke-linecap="round"/><path d="M116 134c0 22 20 14 20 34" fill="none" stroke="${K3}" stroke-width="5" stroke-linecap="round"/>`;

const bandit = () => `${shade(100, 168, 60)}<path d="M44 34l34 22h44l34-22 6 56-16 48-46 26-46-26-16-48Z" fill="${G}" stroke-linejoin="round"/><path d="M50 46l18 14-14 14ZM150 46l-18 14 14 14Z" fill="${K}"/>
  <path d="M40 92l44-6 16 14 16-14 44 6-12 32-34 2-14-14-14 14-34-2Z" fill="${K}"/><circle cx="72" cy="104" r="7" fill="#fff"/><circle cx="128" cy="104" r="7" fill="#fff"/><path d="M92 132h16l-8 9Z" fill="${K}"/>
  <path d="M78 160v24M100 164v22M122 160v24" stroke="${R}" stroke-width="7" stroke-linecap="round"/>`;

const handheld = () => `${shade(100, 180, 44)}<rect x="52" y="22" width="96" height="156" rx="14" fill="${K}"/><rect x="62" y="34" width="76" height="62" rx="5" fill="${W}"/>
  <path d="M70 86V72h10V62h12v10h10V56h12v16h16v14Z" fill="${K3}"/><circle cx="124" cy="48" r="5" fill="${R}"/>
  <path d="M78 112h10v10h10v10H88v10H78v-10H68v-10h10Z" fill="${G}"/><circle cx="114" cy="134" r="8" fill="${R}"/><circle cx="132" cy="118" r="8" fill="${R}"/><path d="M84 160h12M104 160h12" stroke="${G}" stroke-width="4" stroke-linecap="round"/>`;

const putty = () => `${shade(100, 158, 66)}<g transform="translate(0 26)">${keyboard({ w: 168, rows: 4, cols: 12, key: K3 })}</g>
  <path d="M58 96c-10-26 14-48 40-44 14-18 48-10 46 14 20 8 14 40-8 38-4 14-22 14-28 2-8 14-26 12-30-2-10 6-20 0-20-8Z" fill="${R}"/><path d="M78 72c6-8 16-10 24-8" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>`;

const monitor = () => `<rect x="14" y="34" width="172" height="104" rx="6" fill="${K}"/><rect x="20" y="40" width="160" height="90" rx="2" fill="${K2}"/><path d="M20 130 78 72l34 34 22-22 46 46Z" fill="${R}"/><circle cx="142" cy="66" r="10" fill="${W}"/>
  <path d="M92 138h16v22H92Z" fill="${K3}"/><rect x="62" y="158" width="76" height="8" rx="4" fill="${K}"/>`;

const mat = () => `<path d="M30 70h140l22 60H8Z" fill="${K}"/><path d="M34 74h132l19 52H15Z" fill="none" stroke="${K3}" stroke-width="1.5"/>`;
const tower = () => `${shade(100, 182, 56)}<rect x="46" y="18" width="108" height="164" rx="8" fill="${K}"/><rect x="56" y="28" width="88" height="124" rx="4" fill="#3b0c11"/><path d="M56 28h88L56 116Z" fill="#fff" opacity=".07"/>
  <circle cx="100" cy="54" r="17" fill="none" stroke="${R}" stroke-width="4"/><path d="M100 41v26M87 54h26" stroke="${R}" stroke-width="3"/><rect x="62" y="88" width="76" height="30" rx="4" fill="${K2}" stroke="${L}" stroke-width="1.5"/>${[77, 100, 123].map(x => `<circle cx="${x}" cy="103" r="9" fill="${K}" stroke="${G}" stroke-width="2"/>`).join('')}
  <path d="M62 132h76M62 141h50" stroke="${R}" stroke-width="3" stroke-linecap="round"/><circle cx="136" cy="167" r="4" fill="${R}"/>`;
const tablet = () => `${shade(100, 166, 60)}<path d="M120 60l34 104h-14L112 84Z" fill="${G}"/><rect x="26" y="44" width="148" height="104" rx="9" fill="${K}"/><rect x="33" y="51" width="134" height="90" rx="3" fill="${W}"/><circle cx="136" cy="78" r="15" fill="${R}"/><path d="M33 141l38-46 26 28 18-18 36 36Z" fill="${K3}"/><path d="M42 62h46M42 71h30" stroke="${G}" stroke-width="4" stroke-linecap="round"/><rect x="56" y="156" width="92" height="10" rx="5" fill="${K2}"/>`;
const panel = () => `<rect width="200" height="200" fill="#A3A3A3"/><path d="M0 100h200M66 0v100M133 0v100M33 100v100M100 100v100M166 100v100" stroke="#8F8F8F" stroke-width="1"/>${Array.from({ length: 46 }, (_, i) => `<ellipse cx="${(i * 53) % 197}" cy="${(i * 37) % 199}" rx="${.5 + i % 3 * .5}" ry="${.7 + i % 3 * .7}" fill="${i % 2 ? '#8A8A8A' : '#B8B8B8'}"/>`).join('')}`;

// ---- Home ----
const lampBasic = () => `${shade(100, 178, 46)}<path d="M96 96h8v70h-8Z" fill="${G}"/><path d="M70 32h60l24 72H46Z" fill="${W}" stroke="${L}" stroke-width="3" stroke-linejoin="round"/><path d="M46 104h108l-4-13H50Z" fill="${R}"/><rect x="66" y="164" width="68" height="12" rx="6" fill="${K}"/>`;
const lampDome = () => `${shade(100, 178, 50)}<path d="M84 88h32l8 82H76Z" fill="${W}" stroke="${L}" stroke-width="2"/><path d="M30 94a70 62 0 0 1 140 0c0 6-140 6-140 0Z" fill="${R}"/><path d="M50 72c8-18 24-28 42-30" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/><rect x="66" y="164" width="68" height="12" rx="6" fill="${K}"/>`;
const lampRing = () => `${shade(100, 178, 46)}<circle cx="100" cy="82" r="60" fill="none" stroke="${K3}" stroke-width="16"/><circle cx="100" cy="82" r="56" fill="none" stroke="#fff" stroke-width="7"/><path d="M96 146h8v22h-8Z" fill="${G}"/><rect x="62" y="164" width="76" height="12" rx="6" fill="${K}"/><circle cx="124" cy="170" r="3" fill="${R}"/>`;
const floorLamp = () => `${shade(62, 184, 34)}<path d="M62 180V62C62 14 148 6 148 46" fill="none" stroke="${G}" stroke-width="5" stroke-linecap="round"/><path d="M128 46h40l16 36h-72Z" fill="${W}" stroke="${G}" stroke-width="2.5" stroke-linejoin="round"/><path d="M112 82h72l-3-7h-66Z" fill="${R}"/><rect x="36" y="176" width="52" height="8" rx="4" fill="${K}"/>`;
const strip = () => `${shade(96, 174, 56)}${[62, 46, 30].map(r => `<circle cx="96" cy="104" r="${r}" fill="none" stroke="${K}" stroke-width="12"/><circle cx="96" cy="104" r="${r}" fill="none" stroke="${r === 46 ? R : '#fff'}" stroke-width="5" stroke-dasharray="4 8"/>`).join('')}<path d="M158 104c0 40 6 58 26 58" fill="none" stroke="${K}" stroke-width="12" stroke-linecap="round"/><path d="M158 108c0 36 6 54 24 54" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="4 8"/>`;
const stripOn = () => `<rect width="200" height="200" rx="12" fill="${R}" opacity=".45"/><rect x="5" y="6" width="190" height="188" rx="10" fill="#F0354A" opacity=".7"/><rect x="9" y="12" width="182" height="176" rx="8" fill="#fff" opacity=".85"/>`;
const cushion = () => `${shade(100, 176, 62)}<path d="M28 34q72 16 144 0q-14 68 0 138q-72-14-144 0q14-70 0-138Z" fill="${R}" stroke="${R}" stroke-width="6" stroke-linejoin="round"/>${Array.from({ length: 25 }, (_, i) => i % 2 ? '' : `<rect x="${46 + i % 5 * 22}" y="${50 + Math.floor(i / 5) * 21.6}" width="20" height="19.6" rx="3" fill="#fff"/>`).join('')}`;
const rug = () => { const at = (t: number, y: number) => { const k = (y - 70) / 60, l = 30 - 22 * k, r = 170 + 22 * k; return `${(l + (r - l) * t).toFixed(1)} ${y}`; }, band = (a: number, b: number, c: string) => `<path d="M${at(a, 70)}L${at(b, 70)}L${at(b, 130)}L${at(a, 130)}Z" fill="${c}"/>`; return band(0, 1, W) + band(.05, .1, R) + band(.13, .2, K3) + band(.29, .33, R) + band(.42, .58, G) + band(.67, .71, R) + band(.8, .87, K3) + band(.9, .95, R) + `<path d="M${at(0, 70)}L${at(1, 70)}L${at(1, 130)}L${at(0, 130)}Z" fill="none" stroke="${L}" stroke-width="1"/>`; };
const vase = () => `${shade(100, 178, 34)}<path d="M100 92C96 60 84 40 70 22M100 92c2-34 8-56 22-72M100 92c0-30-2-50-4-70" fill="none" stroke="${K3}" stroke-width="3" stroke-linecap="round"/>${([[70, 22], [62, 38], [80, 34], [122, 20], [130, 38], [112, 40], [96, 18], [90, 44]] as const).map(([x, y], i) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="10" fill="${i % 3 ? R : K3}"/>`).join('')}
  <path d="M86 84h28c-2 16 22 26 22 52 0 24-12 40-20 40H84c-8 0-20-16-20-40 0-26 24-36 22-52Z" fill="${W}" stroke="${G}" stroke-width="2.5"/><path d="M92 90c0 20-14 28-14 48 0 16 6 30 12 36M100 88v86M108 90c0 20 14 28 14 48 0 16-6 30-12 36" fill="none" stroke="${L}" stroke-width="3"/>`;
const mirror = () => `<circle cx="100" cy="100" r="74" fill="#DDE1E3" stroke="${K}" stroke-width="8"/><circle cx="100" cy="100" r="78" fill="none" stroke="${G}" stroke-width="3"/><path d="M58 132 132 58M80 146l66-66" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".85"/>`;
const basket = () => `${shade(100, 176, 58)}<path d="M52 84c-4-34 20-44 34-30 12-16 38-12 36 6 18-6 30 6 26 24Z" fill="${R}"/><path d="M34 80h132l-14 88a8 8 0 0 1-8 7H56a8 8 0 0 1-8-7Z" fill="${W}" stroke="${G}" stroke-width="2.5"/>${[98, 116, 134, 152].map((y, i) => `<path d="M${37 + i * 2.8} ${y}q10-8 20 0t20 0t20 0t20 0t20 0t${10 - i} 0" fill="none" stroke="${i % 2 ? L : G}" stroke-width="3"/>`).join('')}<path d="M36 92c-18 0-18 28 4 28M164 92c18 0 18 28-4 28" fill="none" stroke="${K}" stroke-width="7" stroke-linecap="round"/>`;
const drawers = () => `${shade(100, 178, 54)}${([[32, W], [80, G], [128, K2]] as const).map(([y, c], i) => `<rect x="42" y="${y}" width="116" height="46" rx="6" fill="${c}" stroke="${K}" stroke-width="3"/><rect x="82" y="${y + 18}" width="36" height="10" rx="5" fill="${i ? '#fff' : R}"/>`).join('')}`;
const hooks = () => `<rect x="8" y="62" width="184" height="16" rx="8" fill="${K}"/>${[24, 62, 100, 138, 176].map(x => `<path d="M${x} 76v14a7 7 0 0 0 14 0" fill="none" stroke="${G}" stroke-width="5" stroke-linecap="round"/><circle cx="${x}" cy="70" r="3.5" fill="#fff"/>`).join('')}<path d="M56 92c0-14 24-14 24 0" fill="none" stroke="${R}" stroke-width="4"/><path d="M42 92h52l6 52H36Z" fill="${R}"/><path d="M58 112h20" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M145 92l22 12 4 74h-46l4-74Z" fill="${K3}"/><path d="M147 96v82" stroke="${G}" stroke-width="2"/>`;
const shoe = (x: number, y: number, c: string) => `<g transform="translate(${x} ${y})"><path d="M0 0v-17c6 5 12 4 15-1 8 9 21 9 25 14 2 2 1 4 0 4Z" fill="${c}"/><path d="M0 0h41v4H0Z" fill="#fff" stroke="${G}" stroke-width=".8"/></g>`;
const shoeRack = () => `${shade(100, 172, 84)}<path d="M22 60v110M178 60v110" stroke="${K}" stroke-width="7" stroke-linecap="round"/><path d="M22 106h156M22 154h156" stroke="${K}" stroke-width="6"/>${shoe(32, 98, R)}${shoe(82, 98, G)}${shoe(130, 98, W)}${shoe(32, 146, K3)}${shoe(82, 146, W)}${shoe(130, 146, R)}`;
const jar = (x: number, y: number, w: number, h: number, c: string, k: number) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="7" fill="#fff" fill-opacity=".8" stroke="${G}" stroke-width="2.5"/><path d="M${x + 4} ${y + h * (1 - k)}h${w - 8}v${h * k - 9}a5 5 0 0 1-5 5H${x + 9}a5 5 0 0 1-5-5Z" fill="${c}"/><rect x="${x - 3}" y="${y - 12}" width="${w + 6}" height="14" rx="4" fill="${K}"/>`;
const jars = () => `${shade(100, 172, 82)}${jar(18, 74, 50, 96, R, .62)}${jar(76, 106, 50, 64, G, .7)}${jar(76, 46, 50, 46, K3, .5)}${jar(134, 90, 48, 80, '#D8D2C6', .75)}`;
const cup = (x: number, y: number) => `<path d="M${x + 58} ${y + 14}c30-6 30 38-3 34" fill="none" stroke="${K}" stroke-width="8"/><path d="M${x} ${y}h62v44c0 14-8 22-20 22H${x + 20}c-12 0-20-8-20-22Z" fill="#fff" stroke="${G}" stroke-width="2"/><path d="M${x} ${y + 32}h62v12c0 14-8 22-20 22H${x + 20}c-12 0-20-8-20-22Z" fill="${R}"/>`.replace(/H(\d+)c-12/g, 'h-22c-12');
const mugs = () => `${shade(98, 170, 80)}${cup(16, 104)}${cup(106, 104)}`;
const dishRack = () => `${shade(100, 170, 84)}${[52, 78, 104].map((x, i) => `<ellipse cx="${x}" cy="102" rx="17" ry="50" fill="${i === 1 ? R : '#fff'}" stroke="${G}" stroke-width="2.5"/><ellipse cx="${x}" cy="102" rx="9" ry="32" fill="none" stroke="${i === 1 ? '#fff' : L}" stroke-width="2.5"/>`).join('')}<path d="M134 88h36v52a8 8 0 0 1-8 8h-20a8 8 0 0 1-8-8Z" fill="#fff" stroke="${G}" stroke-width="2.5"/><path d="M18 118h164M24 118l6 46h140l6-46M44 118v46M70 118v46M96 118v46M122 118v46M148 118v46" fill="none" stroke="${K}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
const boards = () => `${shade(104, 176, 60)}<g transform="rotate(5 100 170)"><rect x="80" y="28" width="86" height="146" rx="14" fill="${K2}"/><circle cx="123" cy="46" r="7" fill="${L}"/></g><g transform="rotate(-4 90 170)"><rect x="36" y="58" width="82" height="116" rx="14" fill="${W}" stroke="${G}" stroke-width="2.5"/><circle cx="77" cy="76" r="7" fill="${G}"/><path d="M52 104q24-8 50 0M52 126q24-8 50 0M52 148q24-8 50 0" fill="none" stroke="${L}" stroke-width="3"/></g>`;

const draw = {
  lampBasic, lampDome, lampRing, floorLamp, strip, stripOn, cushion, rug, vase, mirror, basket, drawers, hooks, shoeRack, jars, mugs, dishRack, boards,
  monitor, plant, lamp, tray, bandit, handheld, putty, mat, tower, tablet, panel,
  mouseDark: () => mouse({ body: K2, wheel: L }), hpDark: () => headphones({ cup: K2, pad: K }),
  mouseBasic: () => mouse({ body: G, line: '#6d6d6d', wheel: K }), mouseValue: () => mouse({ side: true }), mousePro: () => mouse({ slim: 0.88, body: K2, wheel: R }),
  kbFull: () => keyboard({ w: 188, rows: 5, cols: 14, pad: 38, body: L, key: '#fff' }), kb75: () => keyboard({ w: 172, rows: 6, cols: 14, accent: ['0:0', '3:12'] }), kb65: () => keyboard({ w: 164, rows: 5, cols: 14, body: G, key: K, accent: ['0:0', '4:3'] }),
  hpWired: () => headphones({ big: false, wire: true }), hpValue: () => headphones({ accent: true }), hpPro: () => headphones({ cup: G, band: K3, pad: K }),
};

// ---- Rooms, 1600 x 900. `glow` is the light layer: dim until a poster is hovered, fully on inside a setup page. ----
const FACE = ['100000000001', '110000000011', '121000000121', '122111111221', '122222222221', '113322223311', '133032230331', '133332233331', '012222222210', '001222222100', '000113311000', '000001100000'];
const pixels = (x: number, y: number, s: number) => FACE.map((r, j) => [...r].map((c, i) => c === '0' ? (j === 6 ? `<rect x="${x + i * s}" y="${y + j * s}" width="${s}" height="${s}" fill="#fff"/>` : '') : `<rect x="${x + i * s}" y="${y + j * s}" width="${s + .5}" height="${s + .5}" fill="${c === '1' ? K3 : c === '2' ? G : K}"/>`).join('')).join('');
const desk = (top: string, edge: string) => `<path d="M196 716h26v150h-26ZM1378 716h26v150h-26Z" fill="${edge}"/><path d="M260 560h1080l100 130H160Z" fill="${top}"/><path d="M160 690h1280v26H160Z" fill="${edge}"/>`;
const books = (x: number, y: number) => ([[16, 70, K], [22, 58, R], [14, 76, G], [20, 64, K2], [26, 70, '#fff'], [14, 54, R]] as const).map(([w, h, c]) => { const s = `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/>`; x += w + 3; return s; }).join('');
const bulbs = (y: number, c: string) => `<path d="M0 ${y}Q200 ${y + 70} 400 ${y}T800 ${y}T1200 ${y}T1600 ${y}" fill="none" stroke="${K}" stroke-width="3"/>` + Array.from({ length: 16 }, (_, i) => { const t = (i % 4 + .5) / 4, up = Math.floor(i / 4) % 2 ? -1 : 1; return `<circle cx="${i * 100 + 50}" cy="${y + up * 140 * t * (1 - t) + 9}" r="9" fill="${c}"/>`; }).join('');
// Each room is drawn in layers: back, light, furniture and (for one) lights in front.
type Layers = [back: string, glow: string, top: string, over?: string];
const SCENES: Record<string, (id: string) => Layers> = {
  clean: () => [`<rect width="1600" height="900" fill="#EDEDED"/><rect y="790" width="1600" height="110" fill="#D4D4D4"/><path d="M0 790h1600" stroke="#C4C4C4" stroke-width="4"/>
    <rect x="150" y="80" width="330" height="290" fill="#fff"/><path d="M168 98h138v254H168ZM324 98h138v254H324Z" fill="#DDE1E3"/><path d="M168 98h138l-138 150ZM324 98h138L324 248Z" fill="#fff" opacity=".7"/>
    <rect x="1050" y="246" width="390" height="16" fill="${K}"/>${books(1076, 246)}<rect x="1310" y="186" width="96" height="60" fill="#fff" stroke="${K}" stroke-width="6"/><circle cx="1358" cy="216" r="13" fill="${R}"/><path d="M1280 262v22" stroke="${K}" stroke-width="8"/>`,
    `<path d="M480 80 1060 790H620L150 370V80Z" fill="#fff" opacity=".45"/>`, desk('#fff', K)],
  heist: u => [`<rect width="1600" height="900" fill="#161616"/><rect y="790" width="1600" height="110" fill="#0E0E0E"/><rect x="190" y="70" width="1220" height="400" fill="#2B2B2B"/><circle cx="1230" cy="160" r="44" fill="${W}"/><circle cx="1214" cy="150" r="9" fill="${L}"/>
    ${([[190, 250, 90], [280, 190, 70], [350, 290, 100], [450, 160, 80], [530, 260, 90], [1010, 230, 80], [1090, 300, 70], [1160, 250, 100], [1260, 310, 60], [1320, 220, 90]] as const).map(([x, y, w], n) => `<rect x="${x}" y="${y}" width="${w}" height="${470 - y}" fill="${n % 2 ? '#1B1B1B' : '#202020'}"/>${Array.from({ length: 6 }, (_, i) => (i * 7 + n * 3) % 4 ? '' : `<rect x="${x + 14 + i % 3 * 22}" y="${y + 22 + i * 24}" width="9" height="12" fill="${(i + n) % 3 ? '#E8E0D0' : R}" opacity=".85"/>`).join('')}`).join('')}
    <path d="M190 70h1220v400H190ZM600 70v400M1000 70v400" fill="none" stroke="#0B0B0B" stroke-width="16"/>`,
    `<radialGradient id="${u}r"><stop offset="0" stop-color="#F0354A" stop-opacity=".95"/><stop offset=".45" stop-color="${R}" stop-opacity=".5"/><stop offset="1" stop-color="${R}" stop-opacity="0"/></radialGradient><ellipse cx="800" cy="410" rx="620" ry="360" fill="url(#${u}r)"/><ellipse cx="800" cy="800" rx="760" ry="120" fill="url(#${u}r)" opacity=".8"/>`,
    desk('#565656', '#0B0B0B') + `<path d="M176 720h1248" stroke="#F0354A" stroke-width="5"/>`],
  arcade: u => [`<rect width="1600" height="900" fill="${R}"/>${[0, 400, 800, 1200].map(x => `<rect x="${x}" width="200" height="790" fill="#BC1C2B"/>`).join('')}<rect y="790" width="1600" height="110" fill="#fff"/>${Array.from({ length: 32 }, (_, i) => `<rect x="${(i % 16) * 100}" y="${790 + Math.floor(i / 16) * 55}" width="100" height="55" fill="${(i + Math.floor(i / 16)) % 2 ? K : '#fff'}"/>`).join('')}
    <rect x="196" y="90" width="270" height="290" fill="${K}"/><rect x="210" y="104" width="242" height="262" fill="#fff"/>${pixels(235, 130, 16)}<circle cx="1285" cy="196" r="14" fill="${K}"/>`,
    `<radialGradient id="${u}r"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><ellipse cx="800" cy="330" rx="560" ry="330" fill="url(#${u}r)"/>${Array.from({ length: 25 }, (_, i) => `<circle cx="${20 + i * 65}" cy="34" r="11" fill="#fff"/>`).join('')}`, desk('#EDEDED', K)],
  den: u => [`<rect width="1600" height="900" fill="#7C7C7C"/><rect y="790" width="1600" height="110" fill="#333"/><ellipse cx="800" cy="850" rx="560" ry="34" fill="${R}"/><ellipse cx="800" cy="850" rx="500" ry="27" fill="none" stroke="#fff" stroke-width="4" opacity=".6"/>
    <rect x="150" y="130" width="200" height="236" fill="${K}"/><rect x="164" y="144" width="172" height="208" fill="${W}"/><g transform="translate(168 164) scale(.82)">${bandit().replace(/<ellipse[^>]*>/, '').replace(/<path d="M78 160[^>]*>/, '')}</g><circle cx="1325" cy="184" r="13" fill="${K}"/>`,
    `<radialGradient id="${u}r"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><circle cx="1265" cy="520" r="330" fill="url(#${u}r)"/>`, desk('#DEDEDE', K2), bulbs(52, '#fff')],
};
const win = (x: number, y: number, w: number, h: number, sky: string, frame = '#fff') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${sky}"/><path d="M${x} ${y}h${w}v${h}h-${w}ZM${x + w / 2} ${y}v${h}" fill="none" stroke="${frame}" stroke-width="18"/><rect x="${x - 26}" y="${y + h}" width="${w + 52}" height="16" fill="${frame}"/>`;
Object.assign(SCENES, {
  sunday: () => [`<rect width="1600" height="900" fill="#EDEDED"/><rect y="640" width="1600" height="260" fill="#CFCFCF"/><path d="M0 634h1600" stroke="#fff" stroke-width="12"/>${win(1120, 90, 330, 330, '#DDE1E3')}<rect x="620" y="110" width="150" height="190" fill="#fff" stroke="${K}" stroke-width="7"/><circle cx="695" cy="190" r="38" fill="${R}"/><path d="M640 280l40-44 26 24 22-18 26 38Z" fill="${K3}"/><rect x="800" y="150" width="120" height="150" fill="${K}"/><path d="M822 270v-60a38 38 0 0 1 76 0v60Z" fill="#fff"/>`,
    `<path d="M1120 90h330v330L700 900H180Z" fill="#fff" opacity=".42"/>`,
    `<path d="M470 680h16v44h-16ZM1114 680h16v44h-16Z" fill="${K}"/><rect x="466" y="360" width="668" height="260" rx="44" fill="#6E6E6E"/><rect x="410" y="450" width="118" height="244" rx="46" fill="#7C7C7C"/><rect x="1072" y="450" width="118" height="244" rx="46" fill="#7C7C7C"/><rect x="510" y="548" width="290" height="126" rx="28" fill="${G}"/><rect x="800" y="548" width="290" height="126" rx="28" fill="${G}"/>
      <path d="M1236 548v190M1384 548v190" stroke="${K}" stroke-width="9"/><rect x="1210" y="536" width="200" height="14" rx="7" fill="${K}"/><path d="M700 786l-26 88M900 786l26 88" stroke="${K}" stroke-width="10"/><ellipse cx="800" cy="782" rx="216" ry="24" fill="${K}"/><ellipse cx="800" cy="775" rx="216" ry="22" fill="#2E2E2E"/>`],
  film: u => [`<rect width="1600" height="900" fill="#232323"/><rect y="640" width="1600" height="260" fill="#151515"/>${[0, 60, 120, 180, 1420, 1480, 1540].map((x, i) => `<rect x="${x}" width="60" height="700" fill="${i % 2 ? '#8E1520' : '#A81A28'}"/>`).join('')}`,
    `<radialGradient id="${u}r"><stop offset="0" stop-color="#F0354A" stop-opacity=".9"/><stop offset=".5" stop-color="${R}" stop-opacity=".4"/><stop offset="1" stop-color="${R}" stop-opacity="0"/></radialGradient><ellipse cx="800" cy="350" rx="640" ry="400" fill="url(#${u}r)"/>`,
    `<rect x="536" y="176" width="528" height="314" rx="8" fill="#050505"/><rect x="548" y="188" width="504" height="290" fill="#EDEDED"/><circle cx="905" cy="270" r="46" fill="${R}"/><path d="M548 478v-60l110-104 96 84 74-58 120 90 104-46v94Z" fill="${K}"/><path d="M740 490h120v100H740Z" fill="#0b0b0b"/>
      <path d="M430 690v44M1170 690v44" stroke="#0B0B0B" stroke-width="16"/><rect x="380" y="590" width="840" height="112" rx="8" fill="#5A5A5A"/><path d="M660 590v112M940 590v112" stroke="#3A3A3A" stroke-width="5"/><path d="M500 646h40M780 646h40M1060 646h40" stroke="#fff" stroke-width="7" stroke-linecap="round"/>`],
  dusk: u => [`<rect width="1600" height="900" fill="#4A4A4A"/><rect y="650" width="1600" height="250" fill="#2A2A2A"/><path d="M0 646h1600" stroke="#5A5A5A" stroke-width="10"/>${win(1310, 90, 210, 290, '#C9C9C9')}<circle cx="1360" cy="150" r="18" fill="#fff"/>`,
    `<radialGradient id="${u}r"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><circle cx="415" cy="470" r="380" fill="url(#${u}r)"/>`,
    `<rect x="556" y="310" width="708" height="330" rx="26" fill="#1B1B1B"/><path d="M600 340v240M740 340v240M910 340v240M1080 340v240M1220 340v240" stroke="#2E2E2E" stroke-width="6"/><path d="M576 740v46M1244 740v46" stroke="#0B0B0B" stroke-width="18"/><rect x="540" y="560" width="740" height="190" rx="22" fill="#fff"/><rect x="600" y="470" width="270" height="118" rx="44" fill="${W}"/><rect x="950" y="470" width="270" height="118" rx="44" fill="${W}"/><path d="M540 634q370-34 740 0v106a18 18 0 0 1-18 18H558a18 18 0 0 1-18-18Z" fill="${R}"/><path d="M540 634q370-34 740 0v24q-370-34-740 0Z" fill="#fff"/>
      <path d="M344 740v46M486 740v46" stroke="#0B0B0B" stroke-width="12"/><rect x="326" y="574" width="178" height="170" rx="6" fill="${L}"/><rect x="314" y="560" width="202" height="16" rx="6" fill="#fff"/><path d="M338 658h154" stroke="${G}" stroke-width="4"/><circle cx="415" cy="618" r="7" fill="${K}"/><circle cx="415" cy="700" r="7" fill="${K}"/>`],
  shelf: () => [`<rect width="1600" height="900" fill="#E4E4E4"/>${Array.from({ length: 14 }, (_, i) => `<path d="M0 ${i * 46}h1600" stroke="#F6F6F6" stroke-width="5"/>`).join('')}${Array.from({ length: 14 }, (_, r) => Array.from({ length: 17 }, (_, c) => `<path d="M${c * 100 + r % 2 * 50} ${r * 46}v46" stroke="#F6F6F6" stroke-width="5"/>`).join('')).join('')}<rect y="826" width="1600" height="74" fill="#BDBDBD"/>${win(130, 80, 230, 300, '#DDE1E3')}
    <path d="M1290 0h170v170h70v90h-310v-90h70Z" fill="${K}"/><path d="M1220 236h310" stroke="#fff" stroke-width="5"/>`,
    `<path d="M430 350h740l120 250H320Z" fill="#fff" opacity=".6"/>`,
    `<path d="M476 346v40h-10M1124 346v40h10" fill="none" stroke="${K}" stroke-width="9"/><rect x="420" y="328" width="760" height="18" rx="4" fill="${K}"/><rect x="60" y="626" width="1480" height="190" fill="${R}"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${76 + i * 244}" y="646" width="228" height="154" rx="4" fill="none" stroke="#A81A28" stroke-width="6"/><circle cx="${i % 2 ? 100 + i * 244 : 280 + i * 244}" cy="676" r="9" fill="#fff"/>`).join('')}<rect x="60" y="814" width="1480" height="16" fill="${K}"/><rect x="36" y="598" width="1528" height="30" rx="4" fill="${K}"/><path d="M1300 598v-20h150v20Z" fill="${K3}"/><rect x="1318" y="482" width="112" height="96" rx="12" fill="#fff" stroke="${K}" stroke-width="6"/><path d="M1430 510c40-4 40 46 0 42" fill="none" stroke="${K}" stroke-width="9"/><path d="M1350 482v-14h48v14" fill="none" stroke="${K}" stroke-width="8"/>`],
  out: () => [`<rect width="1600" height="900" fill="#D6D6D6"/><rect y="430" width="1600" height="230" fill="#F2F2F2"/><path d="M0 430h1600" stroke="#fff" stroke-width="12"/>${Array.from({ length: 21 }, (_, i) => `<path d="M${i * 80} 436v220" stroke="#DEDEDE" stroke-width="4"/>`).join('')}<rect y="660" width="1600" height="240" fill="#8C8C8C"/><path d="M0 660h1600" stroke="#fff" stroke-width="12"/>
    <rect x="130" y="70" width="350" height="610" fill="#fff"/><rect x="152" y="92" width="306" height="588" fill="${R}"/><rect x="188" y="130" width="234" height="190" rx="4" fill="#DDE1E3"/><path d="M305 130v190M188 225h234" stroke="${R}" stroke-width="12"/><rect x="188" y="360" width="234" height="280" rx="4" fill="none" stroke="#A81A28" stroke-width="8"/><circle cx="430" cy="400" r="14" fill="#fff"/>`,
    `<path d="M152 680h306L1010 900H470Z" fill="#fff" opacity=".4"/><rect x="188" y="130" width="234" height="190" rx="4" fill="#fff" opacity=".5"/>`,
    `<path d="M1106 536v210M1444 536v210" stroke="${K}" stroke-width="11"/><rect x="1082" y="520" width="386" height="18" rx="6" fill="${K}"/><path d="M1106 680h338" stroke="${K}" stroke-width="7"/>`],
} satisfies typeof SCENES);
const BEHIND = ['wall', 'rug', 'strip', 'mirror'];
const FRAMES: Record<string, string> = { clean: '', heist: `<rect x="20" y="40" width="160" height="90" fill="#121212"/><circle cx="100" cy="84" r="26" fill="none" stroke="${R}" stroke-width="5"/><path d="M100 50v20M100 98v20M66 84h20M114 84h20" stroke="#fff" stroke-width="4"/>`, arcade: `<rect x="20" y="40" width="160" height="90" fill="#121212"/>${([[40, 56], [64, 56], [88, 56], [112, 56], [136, 56], [52, 74], [76, 74], [100, 74], [124, 74]] as const).map(([x, y], i) => `<rect x="${x}" y="${y}" width="16" height="10" fill="${i % 2 ? '#fff' : R}"/>`).join('')}<rect x="84" y="116" width="34" height="6" fill="#fff"/><circle cx="108" cy="102" r="4" fill="#fff"/>` };
// Items are drawn back to front; each is a group the page can dim, hide or swap.
const ORDER = ['wall', 'mirror', 'strip', 'rug', 'hooks', 'floor', 'jars', 'mugs', 'boards', 'dish', 'shoes', 'box', 'basket', 'table', 'soft', 'screen', 'tower', 'plant', 'game', 'light', 'sound', 'tray', 'mat', 'keys', 'mouse', 'clip'];

export type Drawing = keyof typeof draw;

type Drawn = Pick<PublicProduct, 'productType' | 'title' | 'description' | 'tier'>;
const BY_TIER: Record<string, Partial<Record<string, Drawing>>> = {
  Mouse: { budget: 'mouseBasic', value: 'mouseValue', premium: 'mousePro' },
  Keyboard: { budget: 'kbFull', value: 'kb75', premium: 'kb65' },
  Headphones: { budget: 'hpWired', value: 'hpValue', premium: 'hpPro' },
  Lamp: { budget: 'lampBasic', value: 'lampDome', premium: 'lampRing' },
};
const BY_TYPE: Record<string, Drawing> = {
  Mouse: 'mouseDark', Keyboard: 'kb75', Headphones: 'hpDark', Earbuds: 'hpWired', Speaker: 'hpValue', 'Mouse pad': 'mat', Monitor: 'monitor', 'Monitor arm': 'monitor',
  Webcam: 'monitor', Tablet: 'tablet', 'Graphics card': 'tower', 'Game console': 'handheld', 'Cable tray': 'tray', 'Cable organiser': 'bandit', 'Cleaning kit': 'putty',
  Charger: 'tray', 'Power bank': 'tablet', Lamp: 'lampDome', 'Floor lamp': 'floorLamp', 'Light strip': 'strip', Plant: 'plant', Wallpaper: 'panel', Mirror: 'mirror', Rug: 'rug',
  Cushion: 'cushion', Vase: 'vase', Basket: 'basket', 'Drawer box': 'drawers', Hooks: 'hooks', 'Shoe rack': 'shoeRack', Jar: 'jars', Mug: 'mugs', 'Dish rack': 'dishRack', 'Chopping board': 'boards',
};

/** The drawing for a product type; a masked raccoon for types nobody has drawn yet. */
export const drawingOfType = (type: string | null): Drawing => BY_TYPE[type ?? ''] ?? 'bandit';

export function drawingOf(find: Drawn): Drawing {
  const type = typeOf(find) ?? '';
  if (type === 'Lamp' && /\b(?:alarm|sunrise|wake)/i.test(find.title)) return 'lamp';
  return BY_TIER[type]?.[find.tier ?? ''] ?? drawingOfType(type);
}

const noShadow = (markup: string) => markup.replace(/<ellipse[^>]*>/, '');

/** The inside of a 200 x 200 drawing, for an <svg> the caller sizes. */
export const drawing = (name: Drawing, shadow = true) => (shadow ? draw[name]() : noShadow(draw[name]()));

/** One thing in its place. Dark things in dark rooms get a soft light behind them so they stay visible. */
export function sceneItem(setup: Setup, slot: SetupSlot, find: Drawn | null): string {
  let name = find ? drawingOf(find) : drawingOfType(slot.types[0]!);
  if (slot.key === 'strip') name = 'stripOn';
  const [x, y, scale, scaleY] = slot.at;
  const heist = setup.id === 'heist';
  const art = slot.key === 'sound' && !heist ? noShadow(draw[name]()) : draw[name]();
  const halo = setup.id === 'film' && (slot.key === 'sound' || slot.key === 'game') ? '<ellipse cx="100" cy="104" rx="96" ry="100" fill="#fff" opacity=".32"/>'
    : slot.key === 'mouse' && name !== 'mouseBasic' ? '<ellipse cx="100" cy="100" rx="78" ry="98" fill="#fff" opacity=".3"/>' : '';
  const body = `<g transform="translate(${x} ${y}) scale(${scale} ${scaleY})">${halo}${art}${slot.key === 'screen' && name === 'monitor' ? FRAMES[setup.id] ?? '' : ''}</g>`;
  return slot.key === 'sound' && heist
    ? `<ellipse cx="1285" cy="520" rx="104" ry="104" fill="#fff" opacity=".3"/>${body}<path d="M1285 470v132" stroke="${L}" stroke-width="9"/><rect x="1240" y="596" width="90" height="11" rx="5" fill="${L}"/>`
    : body;
}

/** The layers of a scene with its places in drawing order: behind the light, then in front of the furniture. */
export function scene(setup: Setup, id: string) {
  const [back, glow, top, over = ''] = SCENES[setup.id]!(id);
  const slots = [...setup.slots].sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
  return { back, glow, top, over, behind: slots.filter(s => BEHIND.includes(s.key)), front: slots.filter(s => !BEHIND.includes(s.key)) };
}

/** The part of the scene around one place, for "in the room" cards. */
export function closeUp(slot: SetupSlot): string {
  const [x, y, s, sy] = slot.at;
  const w = Math.min(980, Math.max(300, 270 * s)), h = w / 1.09;
  const left = Math.min(1600 - w, Math.max(0, x + 100 * s - w / 2)), top = Math.min(900 - h, Math.max(0, y + 100 * sy - h / 2));
  return [left, top, w, h].map(Math.round).join(' ');
}
