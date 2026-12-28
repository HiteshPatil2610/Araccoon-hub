import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { isRoom, shelfOf, type Shelf } from '../../shared/shelves';
import { roomText, shelfText } from '../../shared/siteText';
import { usePageMeta } from '../lib/pageMeta';
import { openRooms, type RoomFinds } from '../../shared/rooms';
import { shelfList } from '../lib/shelfList';
import { useSiteText } from '../lib/siteText';
import { useCatalog } from '../lib/useCatalog';
import { useLayoutMorph } from '../lib/useLayoutMorph';
import { useSetups } from '../lib/useSetups';
import { CatalogStatus, PublicPage } from '../components/PublicPage';
import { ProductCard } from '../components/ProductCard';
import { FindBoard, SetupPhoto, SetupTile } from '../components/Setup';
import { Title } from '../components/Title';

/** /rooms: a photo of each room. /rooms/<room>: its setups, then every find that suits it. */
export function RoomsPage() {
  const { room: key } = useParams();
  const { products, error, retry } = useCatalog();
  const { setups } = useSetups();
  const text = useSiteText();
  const rooms = useMemo(() => openRooms(products ?? [], setups), [products, setups]);
  usePageMeta(isRoom(key) ? `${roomText(text, key).name} finds — Raccoon Hub` : `${text.roomsTitle} — Raccoon Hub`, isRoom(key) ? roomText(text, key).line : text.roomsLine);
  useLayoutMorph();
  if (key && !isRoom(key)) return <Navigate to="/rooms" replace />;
  if (!products?.length) return <PublicPage><CatalogStatus products={products} error={error} retry={retry} empty={text.emptyCatalog} /></PublicPage>;
  const room = rooms.find(r => r.key === key);
  if (key) return <PublicPage>{room ? <RoomView key={key} room={room} /> : <Empty name={roomText(text, key as RoomFinds['key']).of} />}</PublicPage>;
  return (
    <PublicPage>
      <header className="page-top"><h1><Title>{text.roomsTitle}</Title></h1><p>{text.roomsLine}</p></header>
      {!rooms.length ? <Empty /> : (
        <div className={`photo-wall ${rooms.length % 2 ? 'photo-wall--odd' : ''}`}>
          {rooms.map(r => (
            <article key={r.key} className="photo-tile room-tile">
              <div className="photo-tile__frame"><RoomPhoto room={r} /></div>
              <h2><Link to={`/rooms/${r.key}`}>{roomText(text, r.key).name}<ArrowRight size={24} aria-hidden="true" /></Link></h2>
              <p>{roomText(text, r.key).line} <small>{r.finds.length} {r.finds.length === 1 ? 'find' : 'finds'}</small></p>
            </article>
          ))}
        </div>
      )}
    </PublicPage>
  );
}

/** Prefer owner photography. The living room illustration is editorial, never a product image. */
export function RoomPhoto({ room, sizes }: { room: RoomFinds; sizes?: string }) {
  const setup = room.setups.find(s => s.photoUrl);
  const [failed, setFailed] = useState(false);
  if (!setup && room.key === 'living' && !failed) {
    return <img className="fills-frame" alt="" loading="lazy" decoding="async" width={1200} height={900}
      src="/art/living-1200.webp" srcSet="/art/living-480.webp 480w, /art/living-1200.webp 1200w"
      sizes={sizes ?? '(max-width: 767px) 94vw, 47vw'} onError={() => setFailed(true)} />;
  }
  return setup ? <SetupPhoto setup={{ ...setup, photoAlt: '' }} sizes={sizes} finds={room.board} /> : <FindBoard finds={room.board} />;
}

function Empty({ name }: { name?: string }) {
  return (
    <div className="nothing">
      <img src="/art/video-concept/raccoon-picks-box-720.webp" alt="" width={604} height={720} decoding="async" draggable={false} />
      <h1>{name ? `Still digging for ${name}` : 'Still digging'}</h1>
      <p>There are not enough finds here yet.</p>
      <Link to="/browse" className="btn btn-primary">See all finds</Link>
    </div>
  );
}

function RoomView({ room }: { room: RoomFinds }) {
  const text = useSiteText();
  const { products } = useCatalog();
  const names = roomText(text, room.key);
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const shelves = shelfList(room.finds);
  const shown = shelf ? room.finds.filter(p => shelfOf(p) === shelf) : room.finds;
  return (
    <>
      <nav aria-label="Breadcrumb" className="crumbs"><Link to="/rooms">All rooms</Link></nav>
      <header className="page-top"><h1><Title>{names.name}</Title></h1><p>{names.line}</p></header>
      {room.setups.length > 0 && (
        <section aria-label={`Setups for ${names.of}`} className={room.setups.length > 2 ? 'photo-row' : `photo-wall ${room.setups.length === 1 ? 'photo-wall--odd' : ''}`}>
          {room.setups.slice(0, 3).map(s => <SetupTile key={s.id} setup={s} products={products ?? []} />)}
        </section>
      )}
      {room.finds.length > 0 && (
        <section className={room.setups.length ? 'home-section' : undefined} id="finds" data-morph-root aria-labelledby="suits-title">
          <div className="section-head">
            <h2 id="suits-title">Everything for {names.of}<span className="text-red">.</span></h2>
            <Link to={`/browse?room=${room.key}`} className="text-link">Filter in Browse <ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
          {shelves.length > 1 && (
            <div className="chip-row chip-row--scroll suits-bar" role="group" aria-label="Shelf">
              <button type="button" className="chip-btn" aria-pressed={!shelf} onClick={() => setShelf(null)}>All<small>{room.finds.length}</small></button>
              {shelves.map(s => <button key={s.key} type="button" className="chip-btn" aria-pressed={shelf === s.key} onClick={() => setShelf(s.key)}>{shelfText(text, s.key).name}<small>{s.finds.length}</small></button>)}
            </div>
          )}
          <div className="find-grid">{shown.map(p => <ProductCard key={p.id} product={p} />)}</div>
        </section>
      )}
    </>
  );
}
