/** One cue sheet for the home hero entrance ("night reveal"). Every value is milliseconds from the shared start signal.
    Order: the logo eyes alone in the dark (round), one blink, the letters slide in from both sides and squeeze the eyes
    into the tall OO, the crimson dot drops behind the unseen silhouette and lands, grows into the disc, the mascot fills
    with colour, the lights lift, then supporting details, navigation and film strip, the description and call to action. */
export const HERO_CUES = {
  // The OO eyes are visible before the clock starts, as circles; they blink once while alone.
  blink: 300, blinkLength: 180,
  // The letters enter from both sides; the nearest ones press the eyes into ovals as they land.
  squeeze: 650, squeezeLength: 640,
  dot: 1300, dotDrop: 280, dotSettle: 100,
  disc: 1680, discGrow: 950,
  // A soft light travels with the dot and outlines the silhouette from behind; the growing disc takes over from it.
  glowOut: 1720,
  // The silhouette is in place before the dot arrives, so the dot passes behind the mascot.
  mascot: 1000, colour: 1840, colourFill: 750,
  // The black opening lifts to the theme's own hero background while the disc grows.
  lights: 1950,
  title: 1950, letterStep: 90,
  hub: 2100, captions: 2300, year: 2400,
  nav: 2630, strip: 2630,
  blurb: 2650, cta: 2650, badge: 2800,
  wave: 3900, waveStep: 120, waveAnchor: 3,
} as const;
