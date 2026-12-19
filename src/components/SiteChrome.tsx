import { useCallback, useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Moon, Pause, Play, Sun, X } from 'lucide-react';
import { useTheme } from '../lib/theme';
import { HERO_CUES, SectionLabel, useHeroEntrance, usePrefersReducedMotion } from './cine';
import { useSiteText } from '../lib/siteText';
import { StashNavButton } from './StashNavButton';
import { playStashFlaps, useStashFlaps } from '../lib/useStashFlaps';
import { stashDirection } from '../lib/stashFlaps';
import { BrandLogo } from './BrandLogo';

const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');

/**
 * Scrolls to a storefront section. From another page it moves to the storefront inside the app (no full reload,
 * so the hero intro does not replay) and jumps once the section exists; a second jump corrects for content that
 * loaded above it, unless the visitor has started scrolling.
 */
export function useSectionLink() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const onStorefront = pathname === '/' || pathname.startsWith('/find/');
  const go = useCallback((id: string) => {
    if (onStorefront) { document.getElementById(id)?.scrollIntoView({ behavior: smooth() }); return; }
    let tries = 0;
    let moved = false;
    const stop = () => { moved = true; };
    const guards = ['wheel', 'touchstart', 'keydown'] as const;
    for (const type of guards) window.addEventListener(type, stop, { passive: true });
    const done = () => { for (const type of guards) window.removeEventListener(type, stop); };
    const jump = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
    const seek = () => {
      if (document.getElementById(id)) { jump(); setTimeout(() => { if (!moved) jump(); done(); }, 700); }
      else if (++tries < 120) requestAnimationFrame(seek);
      else done();
    };
    const move = () => { navigate(`/#${id}`); requestAnimationFrame(seek); };
    // Leaving Your lists plays the box flaps, as every other way out of it does; the jump happens behind them.
    const direction = stashDirection(window.location.pathname, '/');
    if (direction) playStashFlaps(direction, '/', move); else move();
  }, [onStorefront, navigate]);
  return { onStorefront, go };
}

/** A link to a storefront section (`/#finds`) that lands on it from any page. */
export function SectionLink({ section: id, className, children }: { section: string; className?: string; children: ReactNode }) {
  const section = useSectionLink();
  return <a href={`/#${id}`} className={className} onClick={e => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); section.go(id); } }}>{children}</a>;
}

/**
 * Fixed nav. Sections marked data-nav-tone="dark" (the black hero) get a dark
 * nav with white type; everything else follows the page theme.
 */
export function Navbar({ wavePaused, onToggleWave }: { wavePaused?: boolean; onToggleWave?: () => void }) {
  const introReady = useHeroEntrance();
  const reducedMotion = usePrefersReducedMotion();
  const [introDone, setIntroDone] = useState(false);
  const introEnabled = introReady !== null && !introDone;
  const { dark, toggle } = useTheme();
  useStashFlaps();
  const [overDark, setOverDark] = useState(true);
  const section = useSectionLink();

  useEffect(() => { if (reducedMotion) setIntroDone(true); }, [reducedMotion]);

  useEffect(() => {
    const hero = document.getElementById('top');
    if (!hero) { setOverDark(false); return; }
    const observer = new IntersectionObserver(([entry]) => {
      const overHero = !!entry?.isIntersecting;
      setOverDark(overHero);
      if (!overHero) setIntroDone(true);
    }, { rootMargin: '-96px 0px 0px' });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  const minimal = section.onStorefront && overDark;
  const waveLabel = wavePaused ? 'Resume wordmark animation' : 'Pause wordmark animation';
  return (
    <header className={`cd-nav ${minimal ? 'cd-nav--minimal' : ''} ${overDark ? 'cd-nav--over-dark' : ''} ${introEnabled ? 'cd-nav--intro' : ''} ${introEnabled && introReady ? 'cd-nav--intro-shown' : ''}`} style={{ '--nav-entry-delay': `${HERO_CUES.nav}ms` } as CSSProperties}
      onFocusCapture={() => setIntroDone(true)} onAnimationEnd={e => { if (e.animationName === 'hero-nav-arrive') setIntroDone(true); }} data-morph-root>
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="cd-nav__inner">
        <Link to="/" onClick={e => { if (window.location.pathname === '/' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); section.go('top'); } }} className="inline-flex items-center min-h-11 pt-1 justify-self-start" aria-label="Raccoon Hub home" data-morph="type">
          <BrandLogo textClassName={minimal ? 'hidden' : 'hidden min-[390px]:inline text-[22px] sm:text-[32px]'} />
        </Link>
        <div className="flex gap-2 justify-self-end items-center" data-morph="move">
          {!minimal && <SectionLink section="finds" className="hidden sm:inline-flex min-h-11 items-center font-semibold">Browse</SectionLink>}
          <StashNavButton showLabel />
          {minimal && onToggleWave && !reducedMotion && (
            <button type="button" className="icon-btn" onClick={onToggleWave} aria-controls="hero-title"
              aria-label={waveLabel} title={waveLabel}>
              {wavePaused ? <Play size={17} aria-hidden /> : <Pause size={17} aria-hidden />}
            </button>
          )}
          <button type="button" onClick={toggle} className="icon-btn" aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
            {dark ? <Sun className="w-[18px] h-[18px]" strokeWidth={1.5} /> : <Moon className="w-[18px] h-[18px]" strokeWidth={1.5} />}
          </button>
        </div>
      </div>
    </header>
  );
}

export function Footer({ categories = [], onBrowse }: { categories?: readonly string[]; onBrowse?: (category: string) => void }) {
  const text = useSiteText();
  return (
    <footer className="mt-auto bg-[var(--stage-bg)] text-[var(--stage-fg)] relative" data-morph-root>
      <div className="h-[3px] bg-[var(--cd-red-500)]" aria-hidden="true" />
      {/* The crimson wordmark band carries most of the page's 10% accent. */}
      <div className="cd-footer__brand">
        <div className="max-w-[var(--page-max)] mx-auto px-[var(--page-gutter)]">
          <p className="font-display text-[clamp(64px,15vw,220px)] leading-[.8] whitespace-nowrap text-center">Raccoon<span className="cd-footer__hub"> Hub</span></p>
        </div>
      </div>
      <div className="max-w-[var(--page-max)] mx-auto px-[var(--page-gutter)]">
        <div className="cd-footer__details">
          <div data-morph="move">
            <SectionLabel>About</SectionLabel>
            <p className="mt-4 text-sm text-[var(--stage-muted)] max-w-xs">{text.footerIdea}</p>
          </div>
          <nav aria-label="Categories" data-morph="move">
            <SectionLabel>Browse</SectionLabel>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1 mt-3">
              <li>{onBrowse ? <button className="min-h-11 font-display text-xl" onClick={() => onBrowse('All')}>All finds</button>
                : <SectionLink section="finds" className="inline-flex min-h-11 items-center font-display text-xl">All finds</SectionLink>}</li>
              {categories.map(c => <li key={c}><button type="button" onClick={() => onBrowse?.(c)} className="inline-flex min-h-11 items-center font-display text-xl hover:text-red transition-colors">{c}</button></li>)}
            </ul>
          </nav>
          <div className="text-sm text-[var(--stage-muted)]" data-morph="move">
            <SectionLabel className="text-[var(--stage-fg)]">Information</SectionLabel>
            <p className="mt-4">Prices and availability are shown on Amazon and may change.</p>
            <details className="mt-2">
              <summary className="cursor-pointer py-3">Privacy and saved lists</summary>
              <p>Your lists are kept in this browser. A shared link includes the list name and product references. Anyone with the link can see that copy. We record outbound product clicks. Amazon handles purchases on its site.</p>
            </details>
            <Link to="/articles" className="inline-flex min-h-11 items-center mt-1 mr-4 eyebrow text-[var(--stage-muted)] hover:text-[var(--stage-fg)]">Journal</Link>
            <Link to="/admin" className="inline-flex min-h-11 items-center mt-1 eyebrow text-[var(--stage-muted)] hover:text-[var(--stage-fg)]">Owner sign-in</Link>
          </div>
          <div className="cd-footer__mascot">
            <img src="/art/video-concept/raccoon-closing-heart.webp" srcSet="/art/video-concept/raccoon-closing-heart-720.webp 676w, /art/video-concept/raccoon-closing-heart.webp 1200w" sizes="(max-width: 639px) 270px, (max-width: 1023px) 340px, 31vw" alt="" aria-hidden="true" loading="lazy" decoding="async" draggable={false} />
          </div>
        </div>
      </div>
      <div className="border-t border-[var(--stage-line)]">
        <p className="max-w-[var(--page-max)] mx-auto px-[var(--page-gutter)] py-5 text-xs text-[var(--stage-muted)]">
          <strong className="text-[var(--stage-fg)] font-semibold">Disclosure:</strong> As an Amazon Associate I earn from qualifying purchases.
          {' '}· © {new Date().getFullYear()} Raccoon Hub
        </p>
      </div>
    </footer>
  );
}

const DISMISS_KEY = 'rh-announcement-dismissed';

/**
 * Owner announcement from Site text: a small banner pinned to the bottom of the page.
 * Hidden when the text is empty; a visitor can close it for the rest of the visit
 * (until the owner changes the text).
 */
export function Announcement() {
  const { announcement, announcementLink } = useSiteText();
  const [dismissed, setDismissed] = useState<string | null>(() => {
    try { return sessionStorage.getItem(DISMISS_KEY); } catch { return null; }
  });
  if (!announcement || dismissed === announcement) return null;

  const close = () => {
    setDismissed(announcement);
    try { sessionStorage.setItem(DISMISS_KEY, announcement); } catch { /* private mode: closes for this page only */ }
  };
  const label = <>{announcement}{announcementLink && <span aria-hidden="true"> →</span>}</>;
  const linkClass = 'min-w-0 flex-1 py-2 text-sm font-semibold underline-offset-4 hover:underline';

  return (
    <aside aria-label="Announcement" className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 pointer-events-none">
      <div className="pointer-events-auto flex max-w-xl items-center gap-2 rounded-full bg-ink text-white pl-5 pr-1.5 shadow-lg border border-white/15">
        {!announcementLink ? <p className="min-w-0 flex-1 py-2 text-sm font-semibold">{announcement}</p>
          : announcementLink.startsWith('/') ? <Link to={announcementLink} className={linkClass}>{label}</Link>
          : <a href={announcementLink} target="_blank" rel="noopener noreferrer" className={linkClass}>{label}</a>}
        <button type="button" onClick={close} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10" aria-label="Close announcement">
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
