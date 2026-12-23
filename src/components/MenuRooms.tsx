import { Link } from 'react-router';
import type { PublicProduct } from '../../shared/types';
import { ROOMS, type Room } from '../../shared/shelves';
import { fillSetup, readySetups } from '../../shared/setups';
import { Scene } from './Rooms';

/** Room pictures for the Browse panel, loaded when it first opens. */
export function MenuRooms({ products, rooms }: { products: readonly PublicProduct[]; rooms: readonly Room[] }) {
  const ready = readySetups(products);
  return (
    <div className="shop-menu__rooms">
      {rooms.map(room => {
        const setup = ready.find(s => s.room === room)!;
        return <Link key={room} to={`/rooms/${room}`}><span className="room-picture"><Scene setup={setup} places={fillSetup(setup, products)} /></span>{ROOMS[room].name}</Link>;
      })}
    </div>
  );
}
