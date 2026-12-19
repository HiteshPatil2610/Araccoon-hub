import { useSyncExternalStore } from 'react';

// Include touch phones in landscape, but keep desktop Follow on wider mouse layouts.
const query = '(max-width: 767px), (pointer: coarse) and (max-height: 600px)';
function subscribe(update: () => void) {
  const media = matchMedia(query);
  media.addEventListener('change', update);
  return () => media.removeEventListener('change', update);
}
const matches = () => matchMedia(query).matches;
export const useHeroPhoneLayout = () => useSyncExternalStore(subscribe, matches, () => false);
