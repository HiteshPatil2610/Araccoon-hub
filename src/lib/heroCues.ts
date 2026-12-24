/**
 * The home page's opening, in milliseconds from one start signal: the disc swells, the raccoon rises in front of it,
 * the letters follow in a quick ripple, then the menu, words and button. Everything overlaps and is over in under a second.
 */
export const HERO_CUES = {
  disc: 0, discGrow: 520,
  mascot: 80, mascotRise: 480,
  title: 60, letterStep: 26, letterRise: 420,
  nav: 340, navDrop: 340,
  cta: 440, ctaFade: 320,
} as const;
