/** One cue sheet for the home hero entrance ("night reveal"). Every value is milliseconds from the shared start signal.
    Order: eyes alone, crimson dot drops behind the unseen silhouette and lands, dot grows into the disc, mascot fills with colour,
    title, supporting details, navigation and film strip, then the description and call to action. */
export const HERO_CUES = {
  // The eyes are already lit before the clock starts; they blink once while alone.
  blink: 120,
  dot: 300, dotDrop: 280, dotSettle: 100,
  disc: 680, discGrow: 950,
  // A soft light travels with the dot and outlines the silhouette from behind; the growing disc takes over from it.
  glowOut: 720,
  // The silhouette is in place before the dot arrives, so the dot passes behind the mascot.
  mascot: 80, colour: 840, colourFill: 750, eyesOut: 960,
  // The black opening lifts to the theme's own hero background as the title begins.
  lights: 950,
  title: 950, letterStep: 90,
  hub: 1100, captions: 1300, year: 1400,
  nav: 1630, strip: 1630,
  blurb: 1650, cta: 1650, badge: 1800,
  wave: 3000, waveStep: 120, waveAnchor: 3,
} as const;
