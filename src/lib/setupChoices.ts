import { useCallback, useSyncExternalStore } from 'react';
import { setupById } from '../../shared/setups';

// A visitor's own swaps in the themed setups, kept only in this browser: setup id to place to find id.

const KEY = 'araccoon_setups';
type Choices = Record<string, Record<string, string>>;
const NONE: Record<string, string> = {};

/** Stored choices with anything damaged, unknown or oversized dropped. */
export function parseChoices(raw: string | null): Choices {
  const out: Choices = {};
  try {
    const value: unknown = raw ? JSON.parse(raw) : null;
    if (!value || typeof value !== 'object') return out;
    for (const [id, places] of Object.entries(value)) {
      const setup = setupById(id);
      if (!setup || !places || typeof places !== 'object') continue;
      const kept = Object.entries(places as Record<string, unknown>)
        .filter((e): e is [string, string] => setup.slots.some(s => s.key === e[0]) && typeof e[1] === 'string' && e[1].length <= 40);
      if (kept.length) out[id] = Object.fromEntries(kept);
    }
  } catch { /* damaged: start again */ }
  return out;
}

let current: Choices | null = null;
const listeners = new Set<() => void>();

function read(): Choices {
  if (!current) {
    try { current = parseChoices(localStorage.getItem(KEY)); } catch { current = {}; }
  }
  return current;
}

const subscribe = (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; };

export function useSetupChoices() {
  const choices = useSyncExternalStore(subscribe, read, read);
  const choose = useCallback((setupId: string, place: string, findId: string) => {
    current = { ...read(), [setupId]: { ...read()[setupId], [place]: findId } };
    try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* kept for this visit only */ }
    listeners.forEach(notify => notify());
  }, []);
  return { chosen: (setupId: string) => choices[setupId] ?? NONE, choose };
}
