/** One cue sheet for the home hero entrance ("night reveal"). Every value is milliseconds from the shared start signal.
    Order: the logo eyes wake alone in the dark (round lenses opening), one natural blink, the letters slide in from both sides and squeeze the eyes
    into the tall OO, the crimson dot drops behind the unseen silhouette and lands, grows into the disc, the mascot fills
    with colour, the lights lift, then supporting details, navigation and film strip, the description and call to action. */
export const HERO_CUES = {
  // The OO eyes wake in the dark as round lenses (lids opening), then blink once while alone.
  wake: 60, wakeLength: 420,
  blink: 560, blinkLength: 220,
  // The letters glide in from both sides; the nearest ones press the eyes into the tall OO as they settle.
  squeeze: 820, squeezeLength: 560,
  dot: 1400, dotDrop: 280, dotSettle: 100,
  disc: 1780, discGrow: 950,
  // A soft light travels with the dot and outlines the silhouette from behind; the growing disc takes over from it.
  glowOut: 1820,
  // The silhouette is in place before the dot arrives, so the dot passes behind the mascot.
  mascot: 1100, colour: 1940, colourFill: 750,
  // The black opening lifts to the theme's own hero background while the disc grows.
  lights: 2050,
  title: 2050, letterStep: 90,
  hub: 2200, captions: 2400, year: 2500,
  nav: 2730, strip: 2730,
  blurb: 2750, cta: 2750, badge: 2900,
  wave: 4000, waveStep: 120, waveAnchor: 3,
} as const;
