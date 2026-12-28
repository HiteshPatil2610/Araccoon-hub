import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { ChevronDown, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { useTheme } from '../lib/theme';
import { HERO_CUES, useHeroEntrance, usePrefersReducedMotion } from './cine';
import { useStashFlaps } from '../lib/useStashFlaps';
import { BrandLogo } from './BrandLogo';
import { NavSearch } from './NavSearch';
import { ShopMenu } from './ShopMenu';
import { StashNavButton } from './StashNavButton';

const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');

/** Categories live in the Browse panel, opened from Menu on smaller screens. */
export function Navbar({ wordmarkStretched, onToggleWordmark }: { wordmarkStretched?: boolean; onToggleWordmark?: () => void }) {
  const introReady = useHeroEntrance();
  const reducedMotion = usePrefersReducedMotion();
  const [introDone, setIntroDone] = useState(false);
  const introEnabled = introReady !== null && !introDone;
  const { dark, toggle } = useTheme();
  useStashFlaps();
  const [overDark, setOverDark] = useState(true);
  const { pathname } = useLocation();
  const onStorefront = pathname === '/', onBrowse = pathname === '/browse';
  const [searching, setSearching] = useState(false);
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
          <button type="button" className={onBrowse ? 'cd-nav__link active' : 'cd-nav__link'} aria-expanded={menu} aria-controls="shop-menu" onClick={e => toggleMenu(e.currentTarget)}>Browse <ChevronDown size={16} aria-hidden="true" /></button>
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
      <ShopMenu open={menu} onClose={closeMenu} opener={opener} />
    </header>
  );
}
