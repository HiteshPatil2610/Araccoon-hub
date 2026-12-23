import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { findPath } from '../../shared/finds';
import { ROOMS, roomsOf, type Room } from '../../shared/shelves';
import { fillSetup, readyRooms, setupById, type Setup } from '../../shared/setups';
import { cardTitle } from '../lib/discovery';
import { useSetupChoices } from '../lib/setupChoices';
import { ProductImage } from './ProductImage';
import { Points, Scene } from './Rooms';
import { Swap, TabList } from './Tabs';

/**
 * One room at a time on a wide stage. The strip below switches rooms; with only one room ready it switches
 * that room's setups instead. Nothing moves on a timer.
 */
export function RoomStage({ products, ready }: { products: readonly PublicProduct[]; ready: readonly Setup[] }) {
  const rooms = useMemo(() => readyRooms(ready), [ready]);
  const byRoom = rooms.length > 1;
  // The stage is dark, so a desk opens on its night setup.
  const opening = (list: readonly Setup[]) => list.find(s => s.id === 'heist') ?? list[0]!;
  const tabs = byRoom ? rooms.map(room => opening(ready.filter(s => s.room === room)).id) : [opening(ready), ...ready.filter(s => s !== opening(ready))].map(s => s.id);
  const [picked, setPicked] = useState(tabs[0]!);
  const [hot, setHot] = useState<string | null>(null);
  const { chosen } = useSetupChoices();
  const setup = ready.find(s => s.id === picked) ?? ready[0]!;
  const tab = byRoom ? tabs.find(id => setupById(id)!.room === setup.room)! : setup.id;
  const places = fillSetup(setup, products, chosen(setup.id));
  const mates = byRoom ? ready.filter(s => s.room === setup.room) : [];
  const suits = products.filter(p => roomsOf(p).includes(setup.room)).length;
  const room: Room = setup.room;

  return (
    <section id="rooms" className="stage" aria-labelledby="rooms-title">
      <div className="section-head">
        <h2 id="rooms-title">{byRoom ? 'Or start with a room' : 'Or start with a setup'}</h2>
        <Link to="/setups" className="text-link">All {ready.length} setups <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <Swap id={setup.id} order={ready.indexOf(setup)} panelId="stage-panel" role="tabpanel" aria-label={byRoom ? ROOMS[room].name : setup.title}>
        <div className="stage__grid">
          <div className="room-picture is-lit"><Scene setup={setup} places={places} /><Points places={places} hot={hot} /></div>
          <div className="stage__text">
            <p className="card-eyebrow">{ROOMS[room].name}</p>
            <h3>{setup.title}</h3>
            <p>{setup.line}</p>
            {mates.length > 1 && (
              <div className="chip-row" role="group" aria-label="Moods for this room">
                {mates.map(m => <button key={m.id} type="button" className="chip-btn" aria-pressed={m === setup} onClick={() => setPicked(m.id)}>{m.title}</button>)}
              </div>
            )}
            <ul className="stage__finds" aria-label="In this picture">
              {places.flatMap(({ slot, find }) => find ? [(
                <li key={slot.key} onPointerEnter={() => setHot(slot.key)} onPointerLeave={() => setHot(null)}>
                  <Link to={findPath(find)} aria-label={`${slot.name}: ${cardTitle(find.title)}`} title={cardTitle(find.title)} className="thumb"
                    onFocus={() => setHot(slot.key)} onBlur={() => setHot(null)}><ProductImage src={find.imageUrl} title={find.title} compact lazy /></Link>
                </li>
              )] : [])}
            </ul>
            <div className="stage__go">
              <Link to={`/setups/${setup.id}`} className="btn btn-primary">Open the setup</Link>
              <Link to={`/rooms/${room}`} className="text-link">{suits} for {ROOMS[room].of} <ArrowRight size={16} aria-hidden="true" /></Link>
            </div>
          </div>
        </div>
      </Swap>
      {tabs.length > 1 && (
        <TabList label={byRoom ? 'Rooms' : 'Setups'} items={tabs} value={tab} onChange={setPicked} controls="stage-panel" className="stage__pick">
          {id => {
            const s = setupById(id)!;
            return <><span className="room-picture"><Scene setup={s} places={fillSetup(s, products, chosen(id))} /></span>{byRoom ? ROOMS[s.room].name : s.title}</>;
          }}
        </TabList>
      )}
    </section>
  );
}
