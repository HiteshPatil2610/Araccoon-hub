import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HERO_SEEN_KEY, heroIntroSeen, markHeroIntroSeen, resetHeroIntroForTests } from '../../src/lib/heroIntro';

const memoryStore = () => {
  const data = new Map<string, string>();
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, data };
};
const brokenStore = {
  getItem: () => { throw new Error('blocked'); },
  setItem: () => { throw new Error('blocked'); },
};

describe('hero entrance plays once per visit', () => {
  beforeEach(() => resetHeroIntroForTests());

  it('plays on the first visit and is finished after it has started', () => {
    const store = memoryStore();
    assert.equal(heroIntroSeen(store), false);
    markHeroIntroSeen(store);
    assert.equal(heroIntroSeen(store), true);
    assert.equal(store.data.get(HERO_SEEN_KEY), '1');
  });

  it('remembers it across page loads in the same tab through session storage', () => {
    const store = memoryStore();
    markHeroIntroSeen(store);
    resetHeroIntroForTests(); // a reload forgets in-memory state
    assert.equal(heroIntroSeen(store), true);
    assert.equal(heroIntroSeen(memoryStore()), false, 'a new tab has its own session');
  });

  it('still counts inside the app when storage is blocked or missing', () => {
    assert.equal(heroIntroSeen(brokenStore), false);
    assert.doesNotThrow(() => markHeroIntroSeen(brokenStore));
    assert.equal(heroIntroSeen(brokenStore), true);
    resetHeroIntroForTests();
    markHeroIntroSeen(null);
    assert.equal(heroIntroSeen(null), true);
  });

  it('uses the same key as the pre-paint script, which skips the black hold once seen', () => {
    const script = readFileSync(new URL('../../public/theme.js', import.meta.url), 'utf8');
    assert.ok(script.includes(`sessionStorage.getItem('${HERO_SEEN_KEY}') === '1'`));
    assert.match(script, /!seen && !window\.matchMedia/);
  });
});
