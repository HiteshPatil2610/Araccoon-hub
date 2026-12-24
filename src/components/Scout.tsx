import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ArrowUp, Dices, Pause, Play, Shirt, Sparkles, X } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { useSiteText } from '../lib/siteText';
import { findPath } from '../../shared/finds';
import { cardSummary, cardTitle } from '../lib/discovery';
import { ProductImage } from './ProductImage';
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
  categories: { name: string; count: number }[];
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
  const scroller = useRef<HTMLDivElement>(null);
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
    controller.current?.update(paused, profile);
    if (greet.current) { controller.current?.greet(); greet.current = false; }
  }, [ready, open, paused, profile, editing]);

  useEffect(() => {
    if (!open) return;
    setMessage('');
    settle();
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

  /** Puts focus back in the panel, also after the pressed button has gone. On a touch screen the keyboard would
      cover the panel, so the search box waits for a tap there. */
  function settle() {
    (matchMedia('(pointer: coarse)').matches ? panel.current : input.current)?.focus({ preventScroll: true });
  }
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
    scroller.current?.scrollTo(0, 0);
  }

  useEffect(() => {
    if (open && message && results.length) controller.current?.found();
  }, [message, open, results]);

  if (!ready) return null;
  const count = results.length;
  // After a question or a shelf the panel turns into its answer; until then it offers the shelves.
  const asked = message || search.trim();
  const answered = Boolean(asked) && !loading && !error;
  const heading = error ? 'I couldn’t load the finds.' : loading ? 'Looking through the box…'
    : !filtered && !count ? text.emptyCatalog
    : !asked ? petText(text.scoutPrompt, profile.name)
    : !count ? `Nothing for “${asked}”.`
    : `${count} ${count === 1 ? 'find' : 'finds'} for “${asked}”.`;
  const again = () => { onCategory(); setMessage(''); settle(); };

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
    <section id="scout-chat" ref={panel} tabIndex={-1} hidden={!open} aria-label={`${profile.name} product search`}>
      <div ref={scroller} className="pet-chat">
        <header className="pet-chat__head">
          <h2 aria-live="polite">{heading}</h2>
          <button type="button" className="pet-chat__icon" aria-label="Close pet search" onClick={close}><X size={20} /></button>
        </header>

        <form className="pet-chat__ask" onSubmit={event => { event.preventDefault(); submit(); }}>
          <input ref={input} aria-label={`Ask ${profile.name} to find products`} value={draft} maxLength={100} autoComplete="off"
            placeholder="Try “mouse under 2k”" enterKeyHint="search" onChange={e => setDraft(e.target.value)} />
          <button type="submit" aria-label="Send search" disabled={!draft.trim()}><ArrowUp size={20} /></button>
        </form>

        {error && <button type="button" className="btn btn-primary pet-chat__all" onClick={onRetry}>Try again</button>}
        {answered && (corrections.length > 0 || unpriced > 0) && <p className="pet-chat__note">
          {corrections.length > 0 && <>I read {corrections.map(c => `“${c.from}” as “${c.to}”`).join(', ')}. </>}
          {unpriced > 0 && <>I left out {unpriced} {unpriced === 1 ? 'find' : 'finds'} with no price.</>}
        </p>}
        {answered && count > 0 && <>
          <ul className="pet-chat__finds">
            {results.slice(0, 3).map(find => (
              <li key={find.id}>
                <span className="thumb"><ProductImage src={find.imageUrl} fit={find.imageFit} title={find.title} compact /></span>
                <span><Link to={findPath(find)}>{cardTitle(find.title)}</Link><small>{cardSummary(find)}</small></span>
              </li>
            ))}
          </ul>
          <button type="button" className="btn btn-primary pet-chat__all" onClick={() => { close(); onShow(); }}>{count > 3 ? `See all ${count}` : 'Show on the page'} <ArrowRight size={18} aria-hidden="true" /></button>
          <button type="button" className="pet-chat__again" onClick={again}>Look for something else</button>
        </>}
        {answered && !count && alternatives.length > 0 && (
          <ul className="pet-chat__shelves" aria-label="Loosen the search">
            {alternatives.map(({ chip, text, count }) => <li key={chip.id}><button type="button" onClick={() => { setMessage(''); onSearch(text); settle(); }}>Without {chip.label.toLowerCase()}<small>{count}</small></button></li>)}
          </ul>
        )}
        {!loading && !error && (!asked || !count) && categories.length > 0 && <>
          <p className="card-eyebrow">{asked ? 'Or open a shelf' : 'Shelves'}</p>
          <ul className="pet-chat__shelves">
            {categories.map(({ name, count }) => <li key={name}><button type="button" onClick={() => { setMessage(name); onCategory(name); settle(); }}>{name}<small>{count}</small></button></li>)}
          </ul>
        </>}

        <footer className="pet-chat__foot">
          {!loading && !error && <button type="button" onClick={surprise} disabled={!count}><Dices size={18} aria-hidden="true" /> Surprise me</button>}
          {!paused && !reduced && <button type="button" onClick={() => controller.current?.perform()}><Sparkles size={18} aria-hidden="true" /> {petActions[profile.outfit]}</button>}
        </footer>
        <div className="pet-chat__pet">
          <strong dir="auto">{profile.name}</strong>
          <button type="button" aria-haspopup="dialog" onClick={() => setEditing(true)}><Shirt size={16} aria-hidden="true" /> Customize</button>
          {!reduced && <button type="button" onClick={() => {
            try { localStorage.setItem(pauseKey, paused ? '0' : '1'); } catch { /* Session only. */ }
            setPaused(!paused);
          }}>{paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />} {paused ? 'Resume' : 'Pause'}</button>}
        </div>
        {sessionOnly && <p role="status" className="pet-chat__note">Storage is unavailable. Changes last until reload.</p>}
      </div>
    </section>
  </div>
  {editing && <Suspense fallback={null}><PetWardrobe frozen={paused || reduced} profile={profile} onSave={saveProfile} onClose={() => setEditing(false)} /></Suspense>}
  </>;
}
