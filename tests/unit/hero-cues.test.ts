import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HERO_CUES as C } from '../../src/lib/heroCues';
import { WORD } from '../../src/lib/heroLetters';

test('the opening is over in under a second, and nothing waits long to start', () => {
  const ends = [C.disc + C.discGrow, C.mascot + C.mascotRise, C.title + (WORD.length - 1) * C.letterStep + C.letterRise, C.nav + C.navDrop, C.cta + C.ctaFade];
  assert.ok(Math.max(...ends) <= 900, String(ends));
  assert.ok(Math.max(C.disc, C.mascot, C.title) <= 100, 'the disc, raccoon and letters move together');
});

test('the scene comes first, then the words and controls', () => {
  assert.ok(C.disc <= C.title && C.title <= C.mascot && C.mascot < C.nav && C.nav < C.cta);
});
