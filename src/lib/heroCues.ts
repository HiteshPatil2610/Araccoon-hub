/** Cue sheet for the opening, in milliseconds from the same start signal. */
export const LETTER_BEATS = [
  { index: 6, start: 740, hit: 1115, pressure: .05, expression: 'peek-right' },
  { index: 3, start: 1400, hit: 1760, pressure: .11, expression: 'peek-left' },
  { index: 7, start: 2105, hit: 2450, pressure: .19, expression: 'surprised' },
  { index: 2, start: 2720, hit: 3080, pressure: .26, expression: 'grumpy' },
  { index: 8, start: 3450, hit: 3750, pressure: .35, expression: 'side-eye' },
  { index: 1, start: 4010, hit: 4320, pressure: .43, expression: 'worried' },
  { index: 9, start: 4685, hit: 5050, pressure: .52, expression: 'squeeze' },
  { index: 0, start: 5380, hit: 5730, pressure: .60, expression: 'dizzy' },
] as const;
export const HERO_MORPH = { start: 6040, end: 6380 } as const;
const finale = HERO_MORPH.end;
export const HERO_CUES = {
  blink: 400, blinkLength: 215, phoneSettle: 500,
  dot: finale + 25, dotDrop: 275, dotSettle: 105,
  disc: finale + 405, discGrow: 820,
  glowOut: finale + 430, glowFade: 665,
  mascot: finale - 225, colour: finale + 485, colourFill: 610,
  lights: finale + 535, lightsFade: 580,
  title: finale + 535, letterStep: 90,
  hub: finale + 655, captions: finale + 745, year: finale + 845,
  nav: finale + 1025, strip: finale + 1025,
  blurb: finale + 1065, cta: finale + 1065, badge: finale + 1135,
  wave: finale + 2605, waveStep: 120, waveAnchor: 3,
} as const;
