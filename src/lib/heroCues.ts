/** One cue sheet for the home hero entrance ("night reveal"). Every value is milliseconds from the shared start signal.
    Order: the logo eyes alone in the dark (wide and expressive), one blink, the letters slide in from both sides and squeeze the eyes
    into the tall OO, the crimson dot drops behind the unseen silhouette and lands, grows into the disc, the mascot fills
    with colour, the lights lift, then supporting details, navigation and film strip, the description and call to action. */
export const HERO_CUES = {
  // The OO eyes are visible before the clock starts, as wide eyes; they glance sideways and blink once.
  blink: 435, blinkLength: 155,
  // The letters enter from both sides; the nearest ones press the eyes into ovals as they land.
  squeeze: 660, squeezeLength: 785, phoneSettle: 500,
  dot: 1470, dotDrop: 275, dotSettle: 105,
  disc: 1850, discGrow: 820,
  // A soft light travels with the dot and outlines the silhouette from behind; the growing disc takes over from it.
  glowOut: 1875, glowFade: 665,
  // The silhouette is in place before the dot arrives, so the dot passes behind the mascot.
  mascot: 1220, colour: 1930, colourFill: 610,
  // The black opening lifts to the theme's own hero background while the disc grows.
  lights: 1980, lightsFade: 580,
  title: 1980, letterStep: 90,
  hub: 2100, captions: 2190, year: 2290,
  nav: 2470, strip: 2470,
  blurb: 2510, cta: 2510, badge: 2580,
  wave: 4050, waveStep: 120, waveAnchor: 3,
} as const;
