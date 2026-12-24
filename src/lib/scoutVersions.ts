import type { PetVersion } from './scout';

// Each version is the same animated body with its own colours and its own parts. The colour names are those of
// scoutArt.ts: k outline, d and g dark fur and hoodie, a trim, m and f fur, c muzzle, w eyes, r and h the accent.
export type Ink = 'k' | 'd' | 'g' | 'a' | 'm' | 'f' | 'c' | 'w' | 'r' | 'h' | 's';
export type Palette = Record<Ink, string>;
const NORMAL: Palette = { k: '#0a0a0a', d: '#19191b', g: '#303034', a: '#515056', m: '#898589', f: '#bcb7b2', c: '#e9e4de', w: '#fff', r: '#c8202f', h: '#e8394a', s: '#780f1c' };

export interface Skin { name: string; swatch: string; colors: Partial<Palette> }
export const skins: Record<PetVersion, readonly [Skin, Skin, Skin]> = {
  Normal: [
    { name: 'Classic', swatch: '#898589', colors: {} },
    { name: 'Snow', swatch: '#e6ebf0', colors: { d: '#5f7488', g: '#8298ab', a: '#a9bccb', m: '#c3ced8', f: '#e4ebf1', c: '#fff', r: '#2f7fd0', h: '#62a8ec' } },
    { name: 'Cocoa', swatch: '#8a5a3b', colors: { d: '#2c1a12', g: '#4a2d1f', a: '#6e4630', m: '#9a6a48', f: '#caa07a', c: '#f0dcc0', r: '#e08a2c', h: '#f6ae55' } },
  ],
  Robot: [
    { name: 'Steel', swatch: '#9aa7b4', colors: { d: '#2b333c', g: '#5c6976', a: '#8492a0', m: '#9aa7b4', f: '#c6d0d9', c: '#e4eaef', w: '#4cffe2', r: '#ed2039', h: '#ff6b7b' } },
    { name: 'Crimson', swatch: '#c8202f', colors: { d: '#3a0d14', g: '#8f1723', a: '#c8202f', m: '#d6404d', f: '#f0a0a6', c: '#ffe3d8', w: '#ffd34d', r: '#f6ba44', h: '#ffe08a' } },
    { name: 'Gold', swatch: '#e0a92e', colors: { d: '#3d2a08', g: '#9a6d14', a: '#c98f1c', m: '#e0a92e', f: '#f8d673', c: '#fff1bd', w: '#7df9ff', r: '#0a0a0a', h: '#4a4a4a' } },
  ],
  Ghost: [
    { name: 'Mist', swatch: '#c9d8ff', colors: { k: '#40508a', d: '#8d9fd6', g: '#a9b9ea', a: '#c0cdf5', m: '#c9d8ff', f: '#e4ecff', c: '#fff', r: '#7d6be0', h: '#a898f5' } },
    { name: 'Slime', swatch: '#8fe36b', colors: { k: '#1c5130', d: '#4fae52', g: '#6bc965', a: '#8fe36b', m: '#a5ec86', f: '#d2f8bd', c: '#f2ffe8', r: '#1f8a4c', h: '#46b873' } },
    { name: 'Ember', swatch: '#ff9a4d', colors: { k: '#7a2114', d: '#dd5a2b', g: '#f07a37', a: '#ff9a4d', m: '#ffb066', f: '#ffd49a', c: '#fff2d6', r: '#c8202f', h: '#ff5a4d' } },
  ],
  'Red panda': [
    { name: 'Russet', swatch: '#c4501f', colors: { k: '#1c0c08', d: '#3a170c', g: '#a8401a', a: '#6b2812', m: '#c4501f', f: '#ef8a45', c: '#fff4e4', r: '#2f8f5b', h: '#54bd82' } },
    { name: 'Honey', swatch: '#e8a33d', colors: { k: '#2a1605', d: '#6b3d0e', g: '#c67f22', a: '#99591a', m: '#e8a33d', f: '#ffd27d', c: '#fffaf0', r: '#c8202f', h: '#e8394a' } },
    { name: 'Berry', swatch: '#a8336f', colors: { k: '#1f0716', d: '#4b1236', g: '#8a2459', a: '#6a1a49', m: '#b03c78', f: '#ec8bb9', c: '#fff0f8', r: '#4cb8c4', h: '#83dce5' } },
  ],
  Dragon: [
    { name: 'Forest', swatch: '#3f9b57', colors: { k: '#08210f', d: '#14502a', g: '#247a40', a: '#3f9b57', m: '#52b56b', f: '#92da95', c: '#f7edb6', w: '#fff6c4', r: '#f6ba44', h: '#ffd982' } },
    { name: 'Lava', swatch: '#d8401f', colors: { k: '#1d0805', d: '#4a120b', g: '#8d2014', a: '#c2331d', m: '#dd4a24', f: '#ff9147', c: '#ffdf8a', w: '#fff2a8', r: '#2b2b30', h: '#515056' } },
    { name: 'Frost', swatch: '#4aa3d8', colors: { k: '#061b33', d: '#123f70', g: '#1f679f', a: '#3488c2', m: '#4aa3d8', f: '#a5dcf5', c: '#f0fbff', w: '#fff', r: '#7a5be0', h: '#a58ff5' } },
  ],
};

const palettes = new Map<string, Palette>();
export function paletteOf(version: PetVersion, skin: number): Palette {
  const key = version + skin;
  let found = palettes.get(key);
  if (!found) palettes.set(key, found = { ...NORMAL, ...(skins[version][skin] ?? skins[version][0]).colors });
  return found;
}

export interface Pen {
  rect: (x: number, y: number, w: number, h: number, c: Ink) => void;
  poly: (c: Ink, ...points: number[]) => void;
  /** Draws once as it is and once mirrored, for the front view. */
  pair: (fn: () => void) => void;
}

export type Part = 'tail' | 'hem' | 'body' | 'ears' | 'face' | 'side tail' | 'side hem' | 'side ears' | 'side face';

/** The parts that make a version more than a colour. Drawn between the layers of the shared body. */
export function drawPart(version: PetVersion, part: Part, { rect, poly, pair }: Pen, blink: boolean) {
  if (version === 'Robot') {
    if (part === 'tail') { for (const [x, y] of [[7, 37], [11, 44], [18, 49]] as const) { rect(x, y, 7, 2, 'k'); rect(x + 1, y + 2, 5, 1, 'a'); } }
    if (part === 'side tail') { for (const [x, y] of [[7, 36], [13, 41], [19, 46]] as const) { rect(x, y, 6, 2, 'k'); rect(x + 1, y + 2, 4, 1, 'a'); } }
    if (part === 'body') { rect(30, 44, 12, 8, 'k'); rect(31, 45, 10, 6, 'd'); rect(32, 47, 2, 2, 'w'); rect(35, 47, 2, 2, blink ? 'd' : 'r'); rect(38, 47, 2, 2, 'w'); }
    if (part === 'ears') {
      pair(() => { rect(13, 4, 11, 12, 'k'); rect(15, 6, 7, 9, 'm'); rect(17, 8, 3, 5, 'd'); });
      rect(35, 2, 2, 7, 'k'); rect(34, 0, 4, 4, 'k'); rect(35, 1, 2, 2, blink ? 'd' : 'r');
    }
    if (part === 'face') {
      pair(() => { rect(21, 15, 15, 19, 'k'); rect(19, 17, 2, 15, 'k'); rect(22, 16, 14, 1, 'a'); rect(13, 24, 4, 7, 'k'); rect(14, 25, 2, 5, 'f'); });
      rect(30, 35, 12, 4, 'k'); for (const x of [31, 34, 37, 40]) rect(x, 36, 1, 2, 'f');
    }
    if (part === 'side ears') { rect(23, 3, 11, 12, 'k'); rect(25, 5, 7, 9, 'm'); rect(27, 7, 3, 5, 'd'); rect(40, 2, 2, 8, 'k'); rect(39, 0, 4, 4, 'k'); rect(40, 1, 2, 2, blink ? 'd' : 'r'); }
    if (part === 'side face') { rect(38, 15, 18, 18, 'k'); rect(39, 16, 16, 1, 'a'); rect(29, 23, 5, 7, 'k'); rect(30, 24, 3, 5, 'f'); }
  }
  if (version === 'Ghost') {
    if (part === 'hem') { poly('k', 22, 48, 50, 48, 53, 61, 48, 57, 44, 63, 40, 58, 36, 63, 32, 58, 28, 63, 24, 57, 19, 61); poly('g', 24, 48, 48, 48, 50, 57, 48, 55, 44, 60, 40, 55, 36, 60, 32, 55, 28, 60, 24, 55, 22, 57); }
    if (part === 'side hem') { poly('k', 22, 47, 45, 47, 45, 57, 40, 62, 36, 58, 31, 63, 27, 58, 20, 62, 16, 59); poly('g', 24, 47, 43, 47, 43, 56, 40, 59, 36, 55, 31, 60, 27, 55, 21, 59); }
    if (part === 'face') pair(() => { rect(20, 34, 4, 2, 'r'); });
  }
  if (version === 'Red panda') {
    if (part === 'tail') { poly('f', 4, 39, 8, 35, 13, 36, 7, 43); poly('f', 10, 49, 15, 44, 19, 44, 14, 51); poly('f', 20, 55, 23, 50, 26, 53, 24, 57); }
    if (part === 'side tail') { poly('f', 4, 37, 8, 32, 13, 33, 7, 41); poly('f', 11, 47, 16, 40, 19, 40, 15, 49); poly('f', 20, 52, 23, 45, 27, 48, 24, 53); }
    if (part === 'ears') pair(() => { poly('c', 16, 12, 16, 7, 18, 5, 22, 5, 26, 9, 22, 9, 19, 10); });
    if (part === 'face') pair(() => { rect(23, 15, 5, 3, 'c'); rect(24, 14, 3, 1, 'c'); poly('c', 15, 29, 19, 25, 23, 29, 22, 35, 18, 33); rect(24, 31, 2, 5, 'a'); });
    if (part === 'side ears') poly('c', 25, 12, 25, 7, 27, 5, 31, 5, 35, 9, 30, 9, 28, 10);
    if (part === 'side face') { rect(43, 13, 5, 3, 'c'); poly('c', 31, 28, 35, 24, 40, 30, 38, 35, 33, 33); }
  }
  if (version === 'Dragon') {
    if (part === 'tail') { for (const [x, y] of [[3, 33], [12, 31], [18, 37]] as const) poly('r', x, y + 6, x + 3, y, x + 6, y + 6); poly('k', 0, 40, 7, 34, 7, 44); poly('r', 1, 40, 6, 36, 6, 43); }
    if (part === 'side tail') { for (const [x, y] of [[6, 26], [13, 29], [19, 35]] as const) poly('r', x, y + 6, x + 3, y, x + 6, y + 6); poly('k', 0, 38, 7, 31, 7, 42); poly('r', 1, 38, 6, 33, 6, 41); }
    if (part === 'body') { for (const [y, w] of [[43, 8], [46, 10], [49, 10], [52, 8]] as const) rect(36 - w / 2, y, w, 2, 'c'); }
    if (part === 'ears') {
      pair(() => { poly('k', 18, 15, 13, 8, 12, 0, 18, 2, 23, 7, 27, 12); poly('c', 19, 13, 15, 7, 14, 2, 18, 4, 22, 8, 25, 12); rect(16, 7, 5, 1, 'm'); rect(19, 10, 4, 1, 'm'); });
      poly('k', 31, 11, 36, 1, 41, 11); poly('r', 33, 11, 36, 4, 39, 11);
    }
    if (part === 'face') pair(() => { rect(16, 28, 2, 2, 'g'); rect(18, 31, 2, 2, 'g'); rect(33, 33, 1, 1, 'k'); rect(27, 37, 2, 3, 'w'); });
    if (part === 'side ears') { poly('k', 33, 15, 25, 9, 20, 1, 27, 2, 35, 7, 40, 13); poly('c', 33, 13, 27, 8, 23, 3, 27, 4, 34, 8, 38, 12); rect(27, 6, 4, 1, 'm'); poly('r', 40, 11, 43, 4, 46, 11); }
    if (part === 'side face') { rect(33, 29, 2, 2, 'g'); rect(36, 32, 2, 2, 'g'); }
  }
}
