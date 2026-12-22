import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowUp, Pause, Play, Shirt, X } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { useSiteText } from '../lib/siteText';
import { cardTitle } from '../lib/discovery';
import { petActions, petText, savedPet, scoutRequest, type PetProfile } from '../lib/scout';
import { mountScout } from '../lib/scoutMotion';
import { HERO_CUES, useHeroEntrance, usePrefersReducedMotion } from './cine';
import './scout.css';

const PetWardrobe = lazy(async () => ({ default: (await import('./PetWardrobe')).PetWardrobe }));
const profileKey = 'araccoon_pet_profile';

interface Props {
  search: string;
  onSearch: (query: string) => void;
  results: PublicProduct[];
  categories: string[];
  onCategory: (category?: string) => void;
  onShow: () => void;
  onSurprise: () => void;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  filtered: boolean;
  corrections: { from: string; to: string }[];
  alternatives: { chip: { id: string; label: string }; text: string; count: number }[];
  unpriced: number;
}

const pauseKey = 'araccoon_scout_paused';

export function Scout({ search, onSearch, results, categories, onCategory, onShow, onSurprise, loading, error, onRetry, filtered, corrections, alternatives, unpriced }: Props) {
  const text = useSiteText();
  const entry = useHeroEntrance();
  const reduced = usePrefersReducedMotion();
  const [ready, setReady] = useState(entry === null || reduced);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [sessionOnly, setSessionOnly] = useState(false);
  const [profile, setProfile] = useState(() => {
    try { return savedPet(localStorage.getItem(profileKey)); } catch { return savedPet(null); }
  });
  function saveProfile(value: PetProfile) {
    try {
      localStorage.setItem(profileKey, JSON.stringify(value));
      setSessionOnly(false);
    } catch { setSessionOnly(true); }
    setProfile(value);
    setEditing(false);
  }
  const [paused, setPaused] = useState(() => {
    try { return localStorage.getItem(pauseKey) === '1'; } catch { return false; }
  });
  const [draft, setDraft] = useState('');
  const [message, setMessage] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const pet = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const controller = useRef<ReturnType<typeof mountScout>>(undefined);
  const greet = useRef(false);

  // Join the same reveal as Browse. Returning visitors skip the entire introduction.
  useEffect(() => {
    if (entry === null || reduced) { setReady(true); return; }
    if (!entry) return;
    const timer = setTimeout(() => { greet.current = true; setReady(true); }, HERO_CUES.cta);
    return () => clearTimeout(timer);
  }, [entry, reduced]);

  useLayoutEffect(() => {
    if (!ready) return;
    const instance = mountScout(pet.current!, panel.current!, hint.current!, () => setOpen(value => !value));
    controller.current = instance;
    return () => instance?.dispose();
  }, [ready]);

  useLayoutEffect(() => {
    controller.current?.update(paused, profile.outfit);
    if (greet.current) { controller.current?.greet(); greet.current = false; }
  }, [ready, open, paused, profile, editing]);

  useEffect(() => {
    if (!open) return;
    setMessage('');
    input.current?.focus({ preventScroll: true });
    const outside = (event: Event) => {
      if (!root.current?.inert && !root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);

  function close() {
    setOpen(false);
    pet.current?.focus({ preventScroll: true });
  }
  function surprise() {
    close();
    onSurprise();
  }
  function submit() {
    if (!draft.trim()) return;
    const request = scoutRequest(draft, profile.name);
    setDraft('');
    setMessage(draft.trim());
    if (request.kind === 'surprise') { if (results.length) surprise(); return; }
    if (request.kind === 'hello') { setMessage(''); return; }
    if (request.kind === 'reset') onCategory();
    else onSearch(request.query);
    if (matchMedia('(pointer: coarse)').matches) input.current?.blur();
    panel.current?.scrollTo(0, 0);
  }

  useEffect(() => {
    if (open && message && results.length) controller.current?.found();
  }, [message, open, results]);

  if (!ready) return null;
  const count = results.length;
  const reply = error ? 'I couldn’t load the catalog.' : loading ? 'Looking through the catalog…'
    : !filtered && !count ? text.emptyCatalog
    : !filtered && !message ? petText(text.scoutPrompt, profile.name)
    : !count ? 'No matches. Try another term or clear the filters.'
    : `I found ${count} ${count === 1 ? 'match' : 'matches'}${search ? ' for “' + search + '”' : ''}. `;

  return <>
  <div ref={root} className="scout" onKeyDown={event => {
    if (open && event.key === 'Escape') { event.preventDefault(); close(); }
  }}>
    <button type="button" ref={pet} className="scout-pet" aria-label={`Search with ${profile.name}`} aria-expanded={open}
      aria-controls="scout-chat" aria-description="Drag or use the arrow keys to move. Activate to search or customize."
      onContextMenu={event => event.preventDefault()}>
      <canvas width="64" height="64" aria-hidden="true" />
    </button>
    <span className="scout-hello" hidden ref={hint}>{petText(text.scoutHello, profile.name)}</span>
    <section id="scout-chat" ref={panel} hidden={!open} aria-label={`${profile.name} product search`}>
      <div className="scout-row">
        <strong dir="auto">{profile.name}</strong>
        <button type="button" aria-haspopup="dialog" onClick={() => setEditing(true)}><Shirt size={16} />Customize</button>
        {!reduced && <button type="button" onClick={() => {
          try { localStorage.setItem(pauseKey, paused ? '0' : '1'); } catch { /* Session only. */ }
          setPaused(!paused);
        }}>{paused ? <Play size={15} /> : <Pause size={15} />}{paused ? 'Resume' : 'Pause'}</button>}
        <button type="button" aria-label="Close pet search" onClick={close}><X size={18} /></button>
      </div>
      {sessionOnly && <p role="status">Storage is unavailable. Changes last until reload.</p>}
      {message && <p className="scout-message">You · {message}</p>}
      <p className="scout-reply" role="status">{reply}
        {!loading && !error && !!count && (filtered || message) && <span>Try {cardTitle(results[0]!.title)}.</span>}
      </p>
      {corrections.length > 0 && <p className="text-sm mb-2">I read {corrections.map(c => `“${c.from}” as “${c.to}”`).join(', ')}.</p>}
      {unpriced > 0 && <p className="text-sm mb-2">I left out {unpriced} {unpriced === 1 ? 'find' : 'finds'} with no price information.</p>}
      <div className="scout-options">
        {!paused && !reduced && <button type="button" onClick={() => controller.current?.perform()}>
          <Play size={14} />{petActions[profile.outfit]}
        </button>}
        {error ? <button onClick={onRetry}>Try again</button> : !loading && <>
          {alternatives.map(({ chip, text, count }) => <button key={chip.id} onClick={() => {
            setMessage(''); onSearch(text);
          }}>Remove {chip.label} ({count})</button>)}
          {!!count && <button onClick={() => { close(); onShow(); }}>Show finds ({count})</button>}
          {filtered ? <button onClick={() => { onCategory(); setMessage(''); }}>Clear filters</button>
            : categories.map(group => <button key={group} onClick={() => { setMessage(group); onCategory(group); }}>{group}</button>)}
          {!!count && <button onClick={surprise}>Surprise me</button>}
        </>}
      </div>
      <form onSubmit={event => { event.preventDefault(); submit(); }}>
        <input ref={input} aria-label={`Ask ${profile.name} to find products`} value={draft} maxLength={100} autoComplete="off"
          placeholder="What are you looking for?" enterKeyHint="search" onChange={e => setDraft(e.target.value)} />
        <button type="submit" aria-label="Send search" disabled={!draft.trim()}><ArrowUp size={20} /></button>
      </form>
    </section>
  </div>
  {editing && <Suspense fallback={null}><PetWardrobe frozen={paused || reduced} profile={profile} onSave={saveProfile} onClose={() => setEditing(false)} /></Suspense>}
  </>;
}
