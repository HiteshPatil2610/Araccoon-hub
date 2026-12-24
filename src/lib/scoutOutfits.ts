import type { Outfit } from './scout';

const ink = '#100f15',
  ivory = '#fff5db',
  red = '#ed2039',
  gold = '#f6ba44',
  tan = '#bc763c',
  violet = '#5741bc',
  blue = '#39336c',
  aqua = '#4cffe2';
export const fabrics = {
  Streetwear: [red, '#9c172e', ivory],
  Gamer: [violet, blue, aqua],
  Detective: ['#e2aa65', tan, ink],
  Ninja: ['#262435', '#131321', '#b31c37'],
  Sleepy: ['#6d67be', '#393367', '#cbc8ff'],
  Astronaut: ['#e9edf2', '#aeb7c4', red],
  Wizard: ['#3a56c4', '#22348a', gold],
} as const;

// The coat follows the torso during pickup. Accessories follow the head.
export function wear(
  g: CanvasRenderingContext2D,
  outfit: Exclude<Outfit, 'Original'>,
  layer: 'head' | 'coat' | 'profile',
  t: number,
  polygon: (color: string, ...points: number[]) => void,
  action = 0,
) {
  const r = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const dot = (x: number, y: number, s: number, c: string) => {
    r(x - s, y, s * 2 + 1, 1, c);
    r(x, y - s, 1, 2 * s + 1, c);
  };
  if (layer === 'coat') {
    const [base, shade, accent] = fabrics[outfit];
    polygon(ink, 22, 39, 49, 39, 55, 44, 54, 52, 47, 53, 46, 57, 25, 57, 24, 53, 17, 51, 18, 45);
    polygon(base, 23, 40, 49, 40, 53, 45, 52, 50, 46, 49, 45, 55, 26, 55, 25, 49, 19, 49, 20, 45);
    r(25, 45, 2, 10, shade);
    r(45, 45, 2, 10, shade);
    r(26, 54, 19, 2, shade);
    r(35, 41, 2, 14, shade);
    r(19, 48, 6, 2, accent);
    r(47, 48, 6, 2, accent);
    r(21, 50, 4, 3, '#62595b');
    r(47, 50, 4, 3, '#62595b');
    if (outfit === 'Streetwear') {
      r(27, 41, 6, 14, ivory);
      r(38, 41, 6, 14, ivory);
      r(30, 44, 2, 5, red);
      r(39, 44, 4, 2, red);
      r(41, 46, 2, 3, red);
    }
    if (outfit === 'Gamer') {
      polygon(aqua, 36, 42, 40, 42, 37, 46, 40, 46, 33, 54, 35, 48, 32, 48);
    }
    if (outfit === 'Detective') {
      polygon(ink, 28, 40, 43, 40, 36, 52);
      r(35, 41, 2, 6, red);
      for (let y of [47, 51]) r(40, y, 2, 2, ink);
    }
    if (outfit === 'Sleepy') {
      for (const [x, y] of [
        [23, 45],
        [31, 49],
        [40, 45],
        [49, 46],
        [42, 52],
      ] as const)
        dot(x, y, 1, ivory);
    }
    if (outfit === 'Astronaut') {
      r(29, 43, 14, 9, ink);
      r(30, 44, 12, 7, shade);
      r(31, 45, 3, 2, red);
      r(35, 45, 3, 2, gold);
      r(31, 48, 10, 1, blue);
    }
    if (outfit === 'Wizard') {
      polygon(ink, 29, 40, 43, 40, 40, 55, 32, 55);
      polygon(blue, 31, 41, 41, 41, 38, 55, 34, 55);
      dot(28, 47, 1, gold);
      dot(46, 51, 1, gold);
    }

    return;
  }
  const profile = layer === 'profile';
  if (profile && outfit === 'Gamer') {
    r(32, 9, 5, 17, ink);
    r(33, 10, 2, 16, violet);
    r(27, 18, 15, 16, ink);
    r(29, 20, 11, 12, violet);
    r(31, 22, 7, 8, blue);
    r(33, 23, 2, 6, aqua);
    r(38, 31, 12, 2, ink);
    r(49, 31, 4, 3, aqua);
    return;
  }
  if (profile && outfit === 'Ninja') {
    r(23, 12, 30, 4, red);
    r(43, 11, 7, 5, ivory);
    polygon(ink, 32, 30, 54, 33, 56, 37, 41, 41, 31, 38);
    r(26, 38, 21, 4, red);
    polygon(red, 28, 38, 13, 31, 6, 34, 17, 40, 29, 41);
    return;
  }
  if (outfit === 'Streetwear') {
    g.save();
    g.translate(0, Math.round(5 * Math.sin(action * Math.PI) ** 4));
    polygon(ink, 15, 15, 20, 7, 27, 3, 40, 2, 48, 6, 52, 13, 61, 12, 63, 15, 60, 17, 18, 18);
    polygon(red, 17, 15, 22, 8, 28, 5, 40, 4, 47, 7, 50, 13);
    r(24, 13, 36, 2, '#ad0c28');
    r(35, 6, 5, 2, ivory);
    r(35, 8, 2, 4, ivory);
    r(38, 9, 2, 3, ivory);
    g.restore();
  }
  if (outfit === 'Gamer') {
    for (let i = 0; i < 2; i++) {
      g.save();
      if (i) {
        g.translate(72, 0);
        g.scale(-1, 1);
      }
      r(20, 9, 4, 15, ink);
      r(22, 6, 7, 5, ink);
      r(27, 4, 9, 4, ink);
      r(22, 10, 2, 8, '#a284f6');
      r(25, 7, 6, 2, '#a284f6');
      r(30, 5, 6, 2, '#a284f6');
      r(13, 17, 12, 17, ink);
      r(11, 20, 15, 11, ink);
      r(14, 19, 9, 13, violet);
      r(15, 20, 6, 11, blue);
      r(16, 21, 2, 8, aqua);
      r(19, 23, 2, 7, '#ff65bd');
      g.restore();
    }
    r(49, 31, 2, 6, ink);
    r(43, 36, 8, 2, ink);
    r(41, 35, 4, 3, aqua);
  }
  if (outfit === 'Detective') {
    polygon(ink, 16, 13, 24, 10, 26, 3, 31, 1, 37, 3, 44, 1, 48, 4, 50, 11, 57, 13, 57, 16, 15, 16);
    polygon('#e2aa65', 25, 11, 28, 4, 32, 3, 37, 5, 43, 3, 46, 5, 48, 11);
    r(18, 13, 36, 2, tan);
    r(28, 9, 18, 2, tan);
    const sweep = Math.sin(Math.PI * action) ** 2;
    const x = profile ? 49 : 14 + Math.round(22 * sweep), y = profile ? 24 : 30 - Math.round(6 * sweep);
    if (profile) r(53, 30, 3, 14, tan);
    else {
      polygon(ink, x + 3, y + 7, x + 5, y + 5, 26, 46, 22, 48);
      r(21, 42, 3, 3, tan);
    }
    // Leave the eye visible through the lens in profile.
    for (let j = -10; j <= 10; j++) {
      const outer = Math.round(Math.sqrt(100 - j * j));
      for (let i = -outer; i <= outer; i++) {
        const d = i * i + j * j;
        if (d > 36) r(x + i, y + j, 1, 1, d > 64 ? ink : gold);
        else if (!profile && sweep < .45) r(x + i, y + j, 1, 1, '#b8e6ed');
      }
    }
    r(x - 4, y - 3, 2, 4, ivory);
    r(x - 2, y - 4, 3, 2, ivory);
  }
  if (outfit === 'Ninja') {
    const z = Math.round(2 * Math.sin(t * 0.4));
    polygon('#b20b21', 27, 36, 10, 32 + z, 2, 26 + z, 4, 34 + z, 1, 36 + z, 14, 40, 26, 41);
    r(21, 12, 30, 4, red);
    r(32, 10, 8, 6, '#ccc7be');
    r(35, 11, 2, 4, ink);
    polygon(ink, 19, 30, 28, 33, 44, 33, 53, 30, 47, 39, 26, 39);
    r(24, 38, 24, 5, red);
    r(28, 42, 17, 2, '#96122c');
    polygon(red, 27, 40, 34, 40, 27, 52);
  }
  if (outfit === 'Astronaut') {
    // A glass bowl: only its rim and two glints, so the face stays clear.
    const cx = profile ? 38 : 36;
    for (let j = -23; j <= 21; j++) {
      const outer = Math.round(Math.sqrt(1 - (j / 23.5) ** 2) * 26), inner = Math.abs(j) > 20 ? 0 : Math.round(Math.sqrt(1 - (j / 21) ** 2) * 23);
      for (const s of [-1, 1]) {
        r(s < 0 ? cx - outer : cx + inner, 23 + j, outer - inner, 1, '#e9edf2');
        r(s < 0 ? cx - outer : cx + outer - 1, 23 + j, 1, 1, ink);
      }
    }
    r(cx - 17, 9, 2, 6, ivory);
    r(cx - 14, 6, 4, 2, ivory);
    r(cx - 15, 42, 30, 3, ink);
    r(cx - 14, 42, 28, 2, red);
  }
  if (outfit === 'Wizard') {
    polygon(ink, 9, 16, 20, 11, 27, 4, 33, 0, 46, 0, 52, 5, 46, 6, 51, 12, 62, 16, 58, 19, 12, 19);
    polygon('#3a56c4', 22, 12, 29, 5, 34, 2, 45, 2, 48, 4, 43, 5, 49, 13);
    r(12, 16, 47, 2, '#22348a');
    r(21, 12, 29, 3, gold);
    dot(34, 7, 1, gold);
    dot(41, 9, 1, ivory);
  }
  if (outfit === 'Sleepy') {
    polygon(ink, 17, 13, 23, 5, 33, 1, 48, 2, 54, 7, 60, 18, 55, 17, 47, 10, 45, 15, 18, 17);
    polygon('#756bd2', 20, 13, 24, 7, 34, 3, 47, 4, 52, 8, 57, 15, 47, 8, 44, 14);
    r(20, 12, 30, 4, ivory);
    r(55, 16, 7, 7, ink);
    r(56, 17, 5, 5, ivory);
    dot(32, 7, 2, gold);
    dot(42, 6, 1, ivory);
  }
}

// Draw in whole pixels so the same action reads at both storefront and wardrobe sizes.
export function drawAction(g: CanvasRenderingContext2D, outfit: Outfit, p: number) {
  const pulse = Math.sin(Math.PI * p);
  const reach = Math.min(1, pulse * 1.8);
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  function disc(x: number, y: number, radius: number, color: string) {
    for (let i = -radius; i <= radius; i++) {
      const w = Math.round(Math.sqrt(radius ** 2 - i ** 2));
      box(x - w, y + i, 2 * w + 1, 1, color);
    }
  }
  function glint(x: number, y: number, color: string) {
    box(x - 2, y, 5, 1, color);
    box(x, y - 2, 1, 5, color);
  }
  function paw(x: number, y: number) {
    disc(x, y, 4, ink);
    disc(x, y, 3, '#898589');
    box(x - 2, y - 1, 1, 2, ink);
    box(x, y - 1, 1, 2, ink);
  }
  if (outfit === 'Original') {
    for (const side of [-1, 1]) paw(36 + side * (14 - 8 * reach), 51 - 5 * reach);
    const x = 36 - 27 * Math.min(1, p * 2);
    const y = 48 - 41 * p;
    const size = pulse > .45 ? 2 : 1;
    ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'].forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] === '1') box(x + (i - 3) * size, y + (j - 3) * size, size, size, i === 1 && j === 1 ? ivory : red);
      }
    });
    if (p > .67 && p < .93) glint(16, y + 5, gold);
  } else if (outfit === 'Streetwear') {
    const lift = Math.min(1, pulse * 1.6);
    const y = 51 - 36 * lift + 4 * Math.sin(Math.PI * reach / 2) * pulse;
    const x = 50 + 6 * lift;
    for (let i = 0; i <= 12; i++) disc(50 + i * .5, 46 + (y - 46) * i / 12, 3, ink);
    box(x - 2, y + 3, 5, 3, red);
    paw(x, y);
    if (pulse > .8) glint(9, 18, gold);
  } else if (outfit === 'Gamer') {
    const y = 51 - 5 * reach;
    const tap = Math.floor(p * 12) % 2;
    box(24, y - 4, 24, 11, ink);
    box(25, y - 3, 22, 8, violet);
    box(27, y, 5, 1, ivory);
    box(29, y - 2, 1, 5, ivory);
    box(41, y + tap, 2, 2, aqua);
    box(44, y - 2 + 1 - tap, 2, 2, red);
    paw(22 + 3 * reach, y + tap + 2);
    paw(50 - 3 * reach, y + 3 - tap);
    for (let i = 0; i < 5; i++) {
      const h = Math.round((4 + 11 * Math.abs(Math.sin(p * 14 + i))) * pulse);
      box(1 + 2 * i, 30 - h, 1, h, i % 2 ? violet : aqua);
    }
  } else if (outfit === 'Detective') {
    if (pulse > .7) glint(56, 31 - 10 * p, gold);
  } else if (outfit === 'Ninja') {
    // Two short smoke bursts leave the eyes visible between them.
    const phase = p < .5 ? p * 2 : (1 - p) * 2;
    if (phase > .5) {
      g.clearRect(0, 0, 64, 64);
      box(24, 20, 24, 10, ink);
      for (const x of [29, 37]) {
        box(x, 23, 6, 3, ivory);
        box(x + (p < .5 ? 1 : 3), 23, 2, 3, ink);
      }
    }
    for (let i = 0; i < 9; i++) {
      const angle = i * Math.PI * 2 / 9;
      const x = 32 + Math.cos(angle) * phase * 32;
      const y = 33 + Math.sin(angle) * phase * 29;
      const radius = Math.round(13 * Math.sin(phase * Math.PI));
      if (radius > 0) {
        disc(x, y, radius, ink);
        disc(x, y - 1, radius - 1, i % 2 ? '#898589' : '#515056');
      }
    }
  } else if (outfit === 'Astronaut') {
    const top = 50 - Math.round(34 * reach);
    box(56, top, 2, 60 - top, ink);
    if (reach > .4) { box(46, top, 10, 8, ink); box(47, top + 1, 9, 6, red); box(50, top + 3, 3, 2, ivory); }
    paw(54, 50);
    if (pulse > .6) { glint(6, 12, ivory); glint(10, 28, gold); }
  } else if (outfit === 'Wizard') {
    const y = 48 - Math.round(16 * reach);
    for (let i = 0; i < 12; i++) box(50 + i * .5, y - i, 2, 2, i > 9 ? gold : ink);
    paw(50, y + 2);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + p * 7, far = 6 + 16 * p;
      if (pulse > .25) glint(Math.round(50 + Math.cos(a) * far * .5 - i * 5 * p), Math.round(y - 12 + Math.sin(a) * far * .5), i % 2 ? gold : i % 3 ? aqua : ivory);
    }
  } else {
    if (p < .8) {
      const radius = Math.round(1 + 10 * p / .8);
      const x = 37 + radius, y = 36 - radius;
      disc(x, y, radius, '#cbc8ff');
      if (radius > 2) {
        disc(x, y, radius - 2, blue);
        box(x - 2, y - radius + 2, 4, 2, ivory);
      }
    } else {
      glint(47, 26 - 40 * (p - .8), gold);
      glint(57, 35 - 22 * (p - .8), violet);
    }
  }
}
