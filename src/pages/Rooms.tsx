import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { ArrowRight } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { findPath } from '../../shared/finds';
import { ROOMS, SHELVES, isRoom, roomsOf, shelfOf, type Room, type Shelf } from '../../shared/shelves';
import { fillSetup, readyRooms, readySetups, type Setup } from '../../shared/setups';
import { ROOMS_META } from '../../shared/sitePages';
import { cardTitle } from '../lib/discovery';
import { usePageMeta } from '../lib/pageMeta';
import { useSetupChoices } from '../lib/setupChoices';
import { shelfList } from '../lib/shelfList';
import { useSiteText } from '../lib/siteText';
import { useCatalog } from '../lib/useCatalog';
import { CatalogStatus, PublicPage } from '../components/PublicPage';
import { ProductCard, SaveDisc } from '../components/ProductCard';
import { ProductImage } from '../components/ProductImage';
import { Points, Scene } from '../components/Rooms';
import { Swap, TabList } from '../components/Tabs';

/** /rooms and /rooms/<room>: one room, its moods, and every find that suits it. */
export function RoomsPage() {
  const { room } = useParams();
  const { products, error, retry } = useCatalog();
  const text = useSiteText();
  const ready = useMemo(() => readySetups(products ?? []), [products]);
  const rooms = useMemo(() => readyRooms(ready), [ready]);
  if (room && !isRoom(room)) return <Navigate to="/rooms" replace />;
  const current = room && isRoom(room) ? room : rooms[0];
  if (!products?.length || !current) return <PublicPage><RoomsMeta room={null} />{products?.length ? <Unready /> : <CatalogStatus products={products} error={error} retry={retry} empty={text.emptyCatalog} />}</PublicPage>;
  return <PublicPage><RoomsMeta room={room ? current : null} /><RoomView products={products} ready={ready} rooms={rooms} room={current} /></PublicPage>;
}

function RoomsMeta({ room }: { room: Room | null }) {
  usePageMeta(room ? `${ROOMS[room].name} finds — Raccoon Hub` : ROOMS_META.title, ROOMS_META.description);
  return null;
}

/** Too few finds for a room yet: say so plainly and offer the ones there are. */
function Unready({ room, count = 0 }: { room?: Room; count?: number }) {
  return (
    <div className="nothing">
      <img src="/art/video-concept/raccoon-picks-box-720.webp" alt="" width={604} height={720} decoding="async" draggable={false} />
      <h2>{room ? `Still digging for ${ROOMS[room].of}` : 'Still digging'}</h2>
      <p>{count ? 'There are not enough finds to furnish this room yet. These are the ones that suit it so far.' : 'There are not enough finds to furnish a room yet.'}</p>
      {!count && <Link to="/browse" className="btn btn-primary">See all finds</Link>}
    </div>
  );
}

function RoomView({ products, ready, rooms, room }: { products: readonly PublicProduct[]; ready: readonly Setup[]; rooms: readonly Room[]; room: Room }) {
  const navigate = useNavigate();
  const { chosen } = useSetupChoices();
  const setups = ready.filter(s => s.room === room);
  const [mood, setMood] = useState<string | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [shelf, setShelf] = useState<Shelf | null>(null);
  const [inRoom, setInRoom] = useState(false);
  const setup = setups.find(s => s.id === mood) ?? setups[0] ?? null;
  const places = setup ? fillSetup(setup, products, chosen(setup.id)) : [];
  const missing = places.filter(p => !p.find);
  const suits = products.filter(p => roomsOf(p).includes(room));
  const shelves = shelfList(suits);
  const shown = shelf ? suits.filter(p => shelfOf(p) === shelf) : suits;
  const tabs = rooms.includes(room) ? rooms : [...rooms, room];

  // On phones the picture is wider than the screen: start in the middle of the room, not at its wall.
  const scroller = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [setup?.id]);

  /** The find standing in one of this room's setups, when any of them has a place for it. */
  const standing = (find: PublicProduct) => {
    for (const s of setups) {
      const slot = s.slots.find(x => x.types.includes(find.productType ?? ''));
      if (slot) return <Scene setup={s} around={slot} places={fillSetup(s, products, { ...chosen(s.id), [slot.key]: find.id })} />;
    }
    return undefined;
  };

  return (
    <>
      {tabs.length > 1 && (
        <TabList label="Rooms" items={tabs} value={room} controls="room" className="room-tabs"
          onChange={r => { setMood(null); setShelf(null); navigate(`/rooms/${r}`, { replace: true, preventScrollReset: true }); }}>
          {r => {
            const s = ready.find(x => x.room === r);
            return <>{s && <span className="room-picture"><Scene setup={s} places={fillSetup(s, products)} /></span>}{ROOMS[r].name}</>;
          }}
        </TabList>
      )}
      <Swap id={room} order={tabs.indexOf(room)} panelId="room" role={tabs.length > 1 ? 'tabpanel' : undefined} aria-label={ROOMS[room].name}>
        <header className="browse-top">
          <h1>{ROOMS[room].name}<span className="text-red">.</span></h1>
          <p>{ROOMS[room].line}</p>
          {setups.length > 1 && (
            <div className="chip-row chip-row--scroll browse-top__end" role="group" aria-label="Moods for this room">
              {setups.map(s => <button key={s.id} type="button" className="chip-btn" aria-pressed={s === setup} onClick={() => setMood(s.id)}>{s.title}</button>)}
            </div>
          )}
        </header>
        {!setup ? <Unready room={room} count={suits.length} /> : (
          <Swap id={setup.id} order={setups.indexOf(setup)}>
            <div className="look">
              <div ref={scroller} className="look__scene"><div className="room-picture is-lit"><Scene setup={setup} places={places} /><Points places={places} hot={hot} onHot={setHot} /></div></div>
              <div className="look__list">
                <h2>{setup.title}</h2>
                <p>{setup.line}</p>
                <ul>
                  {places.flatMap(({ slot, find }) => find ? [(
                    <li key={slot.key} className={`line-item ${hot === slot.key ? 'is-hot' : ''}`} onPointerEnter={() => setHot(slot.key)} onPointerLeave={() => setHot(null)}>
                      <span className="thumb"><ProductImage src={find.imageUrl} title={find.title} compact lazy /></span>
                      <span className="line-item__text"><small>{slot.name}</small><Link to={findPath(find)}>{cardTitle(find.title)}</Link></span>
                      <SaveDisc product={find} />
                    </li>
                  )] : [])}
                </ul>
                {missing.length > 0 && <p className="still-digging">Still digging for: {missing.map(p => p.slot.name.toLowerCase()).join(', ')}.</p>}
                <Link to={`/setups/${setup.id}`} className="btn btn-sun">Make it yours</Link>
              </div>
            </div>
          </Swap>
        )}
      </Swap>

      <section className="home-section" id="finds" data-morph-root aria-labelledby="suits-title">
        <div className="section-head">
          <h2 id="suits-title">Everything for {ROOMS[room].of}<span className="text-red">.</span></h2>
          <Link to={`/browse?room=${room}`} className="text-link">Filter in Browse <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
        <div className="suits-bar">
          {shelves.length > 1 && (
            <div className="chip-row chip-row--scroll" role="group" aria-label="Shelf">
              <button type="button" className="chip-btn" aria-pressed={!shelf} onClick={() => setShelf(null)}>All<small>{suits.length}</small></button>
              {shelves.map(s => <button key={s.key} type="button" className="chip-btn" aria-pressed={shelf === s.key} onClick={() => setShelf(s.key)}>{SHELVES[s.key].name}<small>{s.finds.length}</small></button>)}
            </div>
          )}
          {setup && (
            <div className="segmented" role="group" aria-label="How to show the finds" style={{ '--at': inRoom ? 1 : 0, '--of': 2 } as CSSProperties}>
              <button type="button" aria-pressed={!inRoom} onClick={() => setInRoom(false)}>Photos</button>
              <button type="button" aria-pressed={inRoom} onClick={() => setInRoom(true)}>In the room</button>
            </div>
          )}
        </div>
        <div className="find-grid">{shown.map(p => <ProductCard key={p.id} product={p} picture={inRoom ? standing(p) : undefined} />)}</div>
      </section>
    </>
  );
}
