import type { Shelf } from '../../shared/shelves';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { ChevronDown, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useTheme } from '../lib/theme';
import { HERO_CUES, useHeroEntrance, usePrefersReducedMotion } from './cine';
import { useSiteText } from '../lib/siteText';
import { useStashFlaps } from '../lib/useStashFlaps';
import { useCatalog } from '../lib/useCatalog';
import { shelfList } from '../lib/shelfList';
import { shelfText } from '../../shared/siteText';
import { BrandLogo } from './BrandLogo';
import { NavSearch } from './NavSearch';
import { ShopMenu } from './ShopMenu';
import { StashNavButton } from './StashNavButton';

/** Below 1024px, scrolling down folds the shelf row away and scrolling up brings it back. Sticky bars follow (--nav-stuck). */
function useFoldingShelves() {
  useEffect(() => {
    const small = matchMedia('(max-width: 1023px)'), html = document.documentElement;
    let last = window.scrollY;
    const update = () => {
      const y = Math.max(0, window.scrollY);
      if (!small.matches || y < 160 || y < last - 6) delete html.dataset.nav;
      else if (y > last + 6) html.dataset.nav = 'folded';
      else return; // too small a move to mean anything
      last = y;
    };
    window.addEventListener('scroll', update, { passive: true });
    small.addEventListener('change', update);
    return () => { window.removeEventListener('scroll', update); small.removeEventListener('change', update); delete html.dataset.nav; };
  }, []);
}

const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');

/**
 * The nav bar, the same on every page, in the site's poster lettering. Top row: logo, the ways in, search, stash and
 * theme. Below it a strip in the opposite colour with every shelf, the open one on crimson. The strip steps aside over
 * the hero and while the menu is open. Below 1024px the ways in move into the menu, search opens from its button, and
 * the strip swipes sideways and folds away while the page scrolls down.
 */
export function Navbar({ wordmarkStretched, onToggleWordmark, browseShelves }: { browseShelves?: Shelf[]; wordmarkStretched?: boolean; onToggleWordmark?: () => void }) {
  const introReady = useHeroEntrance();
  const reducedMotion = usePrefersReducedMotion();
  const [introDone, setIntroDone] = useState(false);
  const introEnabled = introReady !== null && !introDone;
  const { dark, toggle } = useTheme();
  useStashFlaps();
  const [overDark, setOverDark] = useState(true);
  const { pathname, search } = useLocation();
  const onStorefront = pathname === '/', onBrowse = pathname === '/browse';
  const text = useSiteText();
  const { products } = useCatalog({ enabled: !onBrowse });
  const shelves = useMemo(() => browseShelves ?? shelfList(products ?? []).map(s => s.key), [browseShelves, products]);
  const shelf = onBrowse ? new URLSearchParams(search).get('shelf') : null;
  const [searching, setSearching] = useState(false);
  const row = useRef<HTMLElement>(null);
  useFoldingShelves();
  // On a phone the open shelf may be off the side of the row: bring it into view.
  useEffect(() => {
    const el = row.current, on = el?.querySelector<HTMLElement>('[aria-current]');
    if (el && on && el.scrollWidth > el.clientWidth) el.scrollTo({ left: on.offsetLeft - 60, behavior: 'instant' });
  }, [shelf, onBrowse, shelves.length]);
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
        <nav aria-label="Main" className="cd-nav__links" data-morph="move">
          <button type="button" className="cd-nav__link" aria-expanded={menu} aria-controls="shop-menu" onClick={e => toggleMenu(e.currentTarget)}>Browse <ChevronDown size={16} aria-hidden="true" /></button>
          <NavLink to="/setups" className="cd-nav__link">Setups</NavLink>
          <NavLink to="/rooms" className="cd-nav__link">Rooms</NavLink>
          <NavLink to="/finder" className="cd-nav__link">Help me choose</NavLink>
        </nav>
        {onBrowse ? <span className="cd-nav__space" /> : <NavSearch open={searching} onClose={() => setSearching(false)} />}
        <div className="cd-nav__tools" data-morph="move">
          <button type="button" className="icon-btn cd-nav__find" aria-label="Search" aria-expanded={onBrowse ? undefined : searching} onClick={() => {
            // Browse has its own large search box: go to that one.
            if (onBrowse) { window.scrollTo({ top: 0, behavior: 'instant' }); document.getElementById('catalog-search')?.focus(); } else { closeMenu(); setSearching(true); }
          }}><Search className="w-[18px] h-[18px]" strokeWidth={1.5} /></button>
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
      <nav ref={row} aria-label="Shelves" className="cd-nav__shelves">
        <Link to="/browse" className="cd-nav__link" aria-current={onBrowse && !shelf ? 'page' : undefined}>All finds</Link>
        {shelves.map(key => <Link key={key} to={`/browse?shelf=${key}`} className="cd-nav__link" aria-current={shelf === key ? 'page' : undefined}>{shelfText(text, key).name}</Link>)}
      </nav>
      <ShopMenu open={menu} onClose={closeMenu} opener={opener} />
    </header>
  );
}
