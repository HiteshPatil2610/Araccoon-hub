import { useCallback, useEffect, useSyncExternalStore } from 'react';
import type { PublicSetup } from '../../shared/setups';
import { api } from './api';
import { initialData } from './initialData';

// The published setups, shared by every page like the catalog (useCatalog.ts): embedded in the first page, then refreshed.

interface State { setups: PublicSetup[] | null; error: string }
const STALE_MS = 60_000;
let state: State | null = null;
let loadedAt = 0;
let loading: Promise<void> | null = null;
const listeners = new Set<() => void>();

function read(): State {
  if (!state) {
    const setups = initialData().setups ?? null;
    if (setups) loadedAt = Date.now();
    state = { setups, error: '' };
  }
  return state;
}
const set = (next: State) => { state = next; listeners.forEach(notify => notify()); };
const load = () => loading ??= api.setups()
  .then(setups => { loadedAt = Date.now(); set({ setups, error: '' }); })
  .catch(e => { if (!read().setups) set({ setups: null, error: e instanceof Error ? e.message : 'Could not load the setups.' }); })
  .finally(() => { loading = null; });
const subscribe = (notify: () => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; };

const NONE: PublicSetup[] = [];

/** `setups` is empty until they arrive; `loading` tells "not yet" from "there are none". */
export function useSetups({ enabled = true } = {}) {
  const { setups, error } = useSyncExternalStore(subscribe, read, read);
  useEffect(() => { if (enabled && (!read().setups || Date.now() - loadedAt > STALE_MS)) void load(); }, [enabled]);
  const retry = useCallback(() => { set({ ...read(), error: '' }); void load(); }, []);
  return { setups: setups ?? NONE, loading: !setups && !error, error, retry };
}
