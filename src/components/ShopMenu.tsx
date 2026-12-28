import { useEffect, useMemo, useRef } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { AISLES, SHELVES, typePlural } from '../../shared/shelves';
import { roomText, shelfText } from '../../shared/siteText';
import { openRooms } from '../../shared/rooms';
import { useSiteText } from '../lib/siteText';
import { useSetups } from '../lib/useSetups';
import { RoomPhoto } from '../pages/Rooms';
import { shelfList, typesOn } from '../lib/shelfList';
import { useCatalog } from '../lib/useCatalog';
import { setupPath } from '../../shared/setups';
import { SetupPhoto } from './Setup';
import { ProductImage } from './ProductImage';

/**
 * The Browse panel: shelves by aisle with their kinds, then rooms. Only shelves with finds are listed.
 * Not a dialog: Escape, a click outside, leaving with Tab or choosing something closes it.
 */
export function ShopMenu({ open, onClose, opener }: { open: boolean; onClose: (refocus?: boolean) => void; opener: React.RefObject<HTMLElement | null> }) {
  const { products } = useCatalog({ enabled: open });
  const panel = useRef<HTMLDivElement>(null);
  const shelves = useMemo(() => shelfList(products ?? []), [products]);
  const { setups } = useSetups({ enabled: open });
  const text = useSiteText();
  const feature = setups.find(s => s.photoUrl);
  const rooms = useMemo(() => openRooms(products ?? [], setups), [products, setups]);
  const { pathname, search } = useLocation();
  const shelf = pathname === '/browse' ? new URLSearchParams(search).get('shelf') ?? '' : null;
  const close = useRef(onClose);
  close.current = onClose;
  const seen = useRef(false); // load the room photos on the first opening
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
                    const types = typesOn(finds), cover = finds.find(f => f.imageUrl);
                    return (
                      <li key={key}>
                        <Link to={`/browse?shelf=${key}`} className="shop-menu__shelf" aria-current={shelf === key ? 'page' : undefined}>
                          <span className="thumb">{seen.current && <ProductImage src={cover?.imageUrl ?? ''} fit={cover?.imageFit} title={shelfText(text, key).name} compact />}</span>
                          <strong>{shelfText(text, key).name}</strong><small>{finds.length}</small>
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
              <div className="shop-menu__rooms">{rooms.map(r => <Link key={r.key} to={`/rooms/${r.key}`}>{seen.current && <span className="photo-tile__frame"><RoomPhoto room={r} sizes="(max-width: 767px) 45vw, 240px" /></span>}{roomText(text, r.key).name}</Link>)}</div>
            </nav>
          )}
          {seen.current && feature && (
            <Link className="shop-menu__feature" to={setupPath(feature.slug)}>
              <span className="photo-tile__frame"><SetupPhoto setup={{ ...feature, photoAlt: '' }} finds={[]} sizes="(max-width: 1023px) 94vw, 28vw" /></span>
              <span><small className="card-eyebrow">Featured setup</small><strong>{feature.title}</strong></span>
              <ArrowRight size={20} aria-hidden="true" />
            </Link>
          )}
          <nav aria-label="Discover" className="shop-menu__more">
            <Link to="/browse" aria-current={shelf === '' ? 'page' : undefined}>All finds <ArrowRight size={18} aria-hidden="true" /></Link>
            {setups.length > 0 && <Link to="/setups">Setups <ArrowRight size={18} aria-hidden="true" /></Link>}
            <Link to="/finder">Help me choose <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link to="/rooms" className="shop-menu__phone">Rooms <ArrowRight size={18} aria-hidden="true" /></Link>
            <Link to="/articles" className="shop-menu__phone">Journal <ArrowRight size={18} aria-hidden="true" /></Link>
          </nav>
        </div>
      </div>
    </div>
  );
}
