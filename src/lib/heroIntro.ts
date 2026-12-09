// The home hero's entrance ("night reveal") plays once per visit. A visit is the browser tab's
// session: coming back to the home page, reloading or opening a find link in the same tab shows
// the hero already finished; a new tab or a later visit plays it again. public/theme.js reads the
// same key before React starts, so a returning page is not first held black.

export const HERO_SEEN_KEY = 'araccoon_hero_seen';

type Store = Pick<Storage, 'getItem' | 'setItem'>;

// Kept in memory as well, so moving around inside the app still counts when storage is blocked.
let seenThisPage = false;

const session = (): Store | null => {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null; // some privacy settings throw on access
  }
};

/** Whether the entrance has already started in this visit. */
export function heroIntroSeen(store: Store | null = session()): boolean {
  if (seenThisPage) return true;
  try {
    return store?.getItem(HERO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

/** Called when the entrance starts: from now on this visit shows the hero finished. */
export function markHeroIntroSeen(store: Store | null = session()): void {
  seenThisPage = true;
  try {
    store?.setItem(HERO_SEEN_KEY, '1');
  } catch {
    // Storage full or blocked: the in-memory flag still covers this page.
  }
}

/** Tests only: forget the in-memory flag. */
export function resetHeroIntroForTests(): void {
  seenThisPage = false;
}
