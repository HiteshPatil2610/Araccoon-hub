import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HERO_CUES as C, HERO_MORPH, LETTER_BEATS } from '../../src/lib/heroCues';

const TITLE_LETTERS = 'Raccoon'.length;
const LETTER_DURATION = 1400; // .poster-title__reveal in src/index.css

test('the disc grows from where the dot landed, after a short rest', () => {
  assert.equal(C.disc, C.dot + C.dotDrop + C.dotSettle);
  assert.ok(C.dotSettle >= 100 && C.dotSettle <= 300);
  assert.ok(C.glowOut >= C.disc && C.glowOut + C.glowFade <= C.disc + C.discGrow, 'the dot light hands over to the disc while it grows');
});

test('the logo eyes are alone, blink, and are squeezed by the letters before the dot', () => {
  assert.ok(C.blink >= 120 && C.blink + C.blinkLength <= LETTER_BEATS[0].start, 'one blink while the eyes are alone');
  assert.ok(HERO_MORPH.start >= LETTER_BEATS.at(-1)!.hit + 280);
  assert.ok(HERO_MORPH.end <= C.dot, 'the OO are formed before the dot drops');
  assert.ok(C.colour + 300 <= C.lights + C.lightsFade, 'the mascot is colouring as the lights lift');
});

test('the reveal follows the intended order', () => {
  const order = [C.dot, C.disc, C.colour, C.title, C.hub, C.captions, C.year, C.nav, C.blurb, C.cta, C.badge, C.wave];
  for (let i = 1; i < order.length; i++) assert.ok(order[i]! >= order[i - 1]!, `cue ${i} starts before cue ${i - 1}`);
  assert.ok(C.mascot + 200 <= C.dot, 'the silhouette is solid before the dot enters, so the dot passes behind it');
  assert.ok(C.lights > C.disc && C.lights < C.disc + C.discGrow, 'the lights lift while the disc is still growing');
  assert.equal(C.lights, C.title, 'the black opening lifts as the title begins');
  assert.equal(C.strip, C.nav);
  assert.ok(C.nav >= C.disc + .75 * C.discGrow, 'navigation follows the disc and mascot reveal');
});

test('the recurring title wave waits for the whole entrance', () => {
  const lastLetterDone = C.title + (TITLE_LETTERS - 1) * C.letterStep + LETTER_DURATION;
  assert.ok(C.wave >= lastLetterDone);
  assert.ok(C.wave >= C.badge + 800);
});

test('the actions are usable within eight seconds even with individual reaction beats', () => {
  assert.ok(C.cta + 350 <= 8000);
});
