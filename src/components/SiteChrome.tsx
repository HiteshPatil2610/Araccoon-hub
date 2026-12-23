import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import { useTheme } from '../lib/theme';
import { HERO_CUES, SectionLabel, useHeroEntrance, usePrefersReducedMotion } from './cine';
import { useSiteText } from '../lib/siteText';
import { StashNavButton } from './StashNavButton';
import { useStashFlaps } from '../lib/useStashFlaps';
import { useCatalog } from '../lib/useCatalog';
import { inAisle, shelfList } from '../lib/shelfList';
import { AISLES, ROOMS, SHELVES } from '../../shared/shelves';
import { readyRooms, readySetups } from '../../shared/setups';
import { ShopMenu } from './ShopMenu';
import { BrandLogo } from './BrandLogo';

const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');

/**
 * Fixed nav. Sections marked data-nav-tone="dark" (the black hero) get a dark
 * nav with white type; everything else follows the page theme. "Browse" opens a panel with every shelf;
 * below 1080px the links move into that panel, behind the menu button.
 */
export function Navbar({ wordmarkStretched, onToggleWordmark }: { wordmarkStretched?: boolean; onToggleWordmark?: () => void }) {
  const introReady = useHeroEntrance();
  const reducedMotion = usePrefersReducedMotion();
  const [introDone, setIntroDone] = useState(false);
  const introEnabled = introReady !== null && !introDone;
  const { dark, toggle } = useTheme();
  useStashFlaps();
  const [overDark, setOverDark] = useState(true);
  const onStorefront = useLocation().pathname === '/';
  const [menu, setMenu] = useState(false);
  const opener = useRef<HTMLButtonElement | null>(null);
  const toggleMenu = (from: HTMLButtonElement) => { opener.current = from; setMenu(on => !on); };
  const closeMenu = useCallback((refocus = false) => { setMenu(false); if (refocus) opener.current?.focus(); }, []);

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

  const minimal = onStorefront && overDark && !menu;
  return (
    <header className={`cd-nav ${minimal ? 'cd-nav--minimal' : ''} ${overDark && !menu ? 'cd-nav--over-dark' : ''} ${menu ? 'cd-nav--menu' : ''} ${introEnabled ? 'cd-nav--intro' : ''} ${introEnabled && introReady ? 'cd-nav--intro-shown' : ''}`} style={{ '--nav-entry-delay': `${HERO_CUES.nav}ms` } as CSSProperties}
      onFocusCapture={() => setIntroDone(true)} onAnimationEnd={e => { if (e.animationName === 'hero-nav-arrive') setIntroDone(true); }} data-morph-root>
      <a href="#main" className="skip-link">Skip to content</a>
      <div className="cd-nav__inner">
        <Link to="/" onClick={e => { if (window.location.pathname === '/' && !e.metaKey && !e.ctrlKey) { e.preventDefault(); window.scrollTo({ top: 0, behavior: smooth() }); } }} className="inline-flex items-center min-h-11 pt-1 justify-self-start" aria-label="Raccoon Hub home" data-morph="type">
          <BrandLogo textClassName={minimal ? 'hidden' : 'hidden min-[390px]:inline text-[22px] sm:text-[32px]'} />
        </Link>
        <div className="cd-nav__links" data-morph="move">
          <button type="button" className="cd-nav__link" aria-expanded={menu} aria-controls="shop-menu" onClick={e => toggleMenu(e.currentTarget)}>Browse <ChevronDown size={16} aria-hidden="true" /></button>
          <NavLink to="/rooms" className="cd-nav__link">Rooms</NavLink>
          <NavLink to="/setups" className="cd-nav__link">Setups</NavLink>
          <NavLink to="/finder" className="cd-nav__link">Help me choose</NavLink>
        </div>
        <div className="flex gap-2 justify-self-end items-center" data-morph="move">
          <StashNavButton showLabel />
          {minimal && onToggleWordmark && !reducedMotion && (
            <button type="button" className="icon-btn wordmark-mode-btn" onClick={onToggleWordmark} aria-controls="hero-title">
              {wordmarkStretched ? 'Follow' : 'Stretch'}
            </button>
          )}
          <button type="button" onClick={toggle} className="icon-btn" aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>
            {dark ? <Sun className="w-[18px] h-[18px]" strokeWidth={1.5} /> : <Moon className="w-[18px] h-[18px]" strokeWidth={1.5} />}
          </button>
          <button type="button" className="icon-btn cd-nav__menu" aria-label="Menu" aria-expanded={menu} aria-controls="shop-menu" onClick={e => toggleMenu(e.currentTarget)}>
            {menu ? <X className="w-[18px] h-[18px]" strokeWidth={1.5} /> : <Menu className="w-[18px] h-[18px]" strokeWidth={1.5} />}
          </button>
        </div>
      </div>
      <ShopMenu open={menu} onClose={closeMenu} opener={opener} />
    </header>
  );
}

const footerLink = 'inline-flex min-h-11 items-center font-display text-xl hover:text-red transition-colors';

export function Footer() {
  const text = useSiteText();
  // Reads what the page already loaded; the footer never fetches the catalog on its own.
  const { products } = useCatalog({ enabled: false });
  const shelves = useMemo(() => shelfList(products ?? []), [products]);
  const rooms = useMemo(() => readyRooms(readySetups(products ?? [])), [products]);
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
          <nav aria-label="Site" className="cd-footer__nav" data-morph="move">
            {(['desk', 'home'] as const).map(aisle => {
              const list = inAisle(shelves, aisle);
              return list.length > 0 && (
                <div key={aisle}>
                  <SectionLabel trail={false}>{AISLES[aisle]}</SectionLabel>
                  <ul>{list.map(({ key }) => <li key={key}><Link to={`/browse?shelf=${key}`} className={footerLink}>{SHELVES[key].name}</Link></li>)}</ul>
                </div>
              );
            })}
            {rooms.length > 1 && (
              <div>
                <SectionLabel trail={false}>Rooms</SectionLabel>
                <ul>{rooms.map(room => <li key={room}><Link to={`/rooms/${room}`} className={footerLink}>{ROOMS[room].name}</Link></li>)}</ul>
              </div>
            )}
            <div>
              <SectionLabel trail={false}>Explore</SectionLabel>
              <ul>
                <li><Link to="/browse" className={footerLink}>All finds</Link></li>
                <li><Link to="/setups" className={footerLink}>Setups</Link></li>
                <li><Link to="/finder" className={footerLink}>Help me choose</Link></li>
                <li><Link to="/articles" className={footerLink}>Journal</Link></li>
              </ul>
            </div>
          </nav>
          <div className="text-sm text-[var(--stage-muted)]" data-morph="move">
            <SectionLabel className="text-[var(--stage-fg)]">Information</SectionLabel>
            <p className="mt-4">Prices and availability are shown on Amazon and may change.</p>
            <details className="mt-2">
              <summary className="cursor-pointer py-3">Privacy and saved lists</summary>
              <p>Your lists are kept in this browser. A shared link includes the list name and product references. Anyone with the link can see that copy. We record outbound product clicks. Amazon handles purchases on its site.</p>
            </details>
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
