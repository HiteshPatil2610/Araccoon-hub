import { lazy, Suspense, useEffect, useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { AISLES, ROOMS, SHELVES, typePlural } from '../../shared/shelves';
import { readyRooms, readySetups } from '../../shared/setups';
import { shelfList, typesOn } from '../lib/shelfList';
import { useCatalog } from '../lib/useCatalog';
import { ProductImage } from './ProductImage';

const MenuRooms = lazy(async () => ({ default: (await import('./MenuRooms')).MenuRooms }));

/**
 * The Browse panel: shelves by aisle with their kinds, then rooms. Only shelves with finds are listed.
 * Not a dialog: Escape, a click outside, leaving with Tab or choosing something closes it.
 */
export function ShopMenu({ open, onClose, opener }: { open: boolean; onClose: (refocus?: boolean) => void; opener: React.RefObject<HTMLElement | null> }) {
  const { products } = useCatalog({ enabled: open });
  const panel = useRef<HTMLDivElement>(null);
  const shelves = useMemo(() => shelfList(products ?? []), [products]);
  const rooms = useMemo(() => readyRooms(readySetups(products ?? [])), [products]);
  const { pathname, search } = useLocation();
  const close = useRef(onClose);
  close.current = onClose;
  const seen = useRef(false); // draw the rooms once, on the first opening
  if (open) seen.current = true;

  useEffect(() => { close.current(); }, [pathname, search]);
  useEffect(() => {
    if (!open) return;
    const inside = (target: EventTarget | null) => target instanceof Node && Boolean(panel.current?.contains(target) || opener.current?.contains(target));
    const onDown = (e: PointerEvent) => { if (!inside(e.target)) close.current(); };
    const onFocus = (e: FocusEvent) => { if (!inside(e.target)) close.current(); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close.current(true); } };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, opener]);

  return (
    <div ref={panel} id="shop-menu" className={`shop-menu ${open ? 'is-open' : ''}`} inert={!open}>
      <div className="shop-menu__in">
        <div className="shop-menu__aisles">
          {(['desk', 'home'] as const).map(aisle => {
            const list = shelves.filter(s => SHELVES[s.key].aisle === aisle);
            if (!list.length) return null;
            return (
              <nav key={aisle} aria-label={AISLES[aisle]}>
                <p className="card-eyebrow">{AISLES[aisle]}</p>
                <ul className="shop-menu__shelves">
                  {list.map(({ key, finds }) => {
                    const types = typesOn(finds);
                    return (
                      <li key={key}>
                        <Link to={`/browse?shelf=${key}`} className="shop-menu__shelf">
                          <span className="thumb"><ProductImage src={finds.find(f => f.imageUrl)?.imageUrl ?? ''} title={SHELVES[key].name} compact /></span>
                          <strong>{SHELVES[key].name}</strong><small>{finds.length}</small>
                        </Link>
                        {types.length > 1 && <ul className="shop-menu__types">{types.map(t => <li key={t}><Link to={`/browse?shelf=${key}&type=${encodeURIComponent(t)}`}>{typePlural(t)}</Link></li>)}</ul>}
                      </li>
                    );
                  })}
                </ul>
              </nav>
            );
          })}
          {!products && <p className="text-sm text-muted-fg" role="status">Loading the shelves…</p>}
        </div>
        <div className="shop-menu__side">
          {rooms.length > 0 && products && (
            <nav aria-label="Rooms">
              <p className="card-eyebrow">By room</p>
              {seen.current && <Suspense fallback={<div className="shop-menu__rooms">{rooms.map(r => <Link key={r} to={`/rooms/${r}`}>{ROOMS[r].name}</Link>)}</div>}><MenuRooms products={products} rooms={rooms} /></Suspense>}
            </nav>
          )}
          <nav aria-label="More ways in" className="shop-menu__more">
            <Link to="/browse">All finds <ArrowRight size={18} aria-hidden="true" /></Link>
            {rooms.length > 0 && <Link to="/setups">Themed setups <ArrowRight size={18} aria-hidden="true" /></Link>}
            <Link to="/finder">Help me choose <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link to="/articles" className="shop-menu__phone">Journal <ArrowRight size={18} aria-hidden="true" /></Link>
          </nav>
        </div>
      </div>
    </div>
  );
}
