import type { PublicProduct } from './types';
import { findsIn, type PublicSetup } from './setups';
import { ROOM_KEYS, roomsOf, type Room } from './shelves';

/** Fewer finds than this, and no setup, and a room is not worth a page of its own yet. */
export const ROOM_FINDS = 3;

export interface RoomFinds { key: Room; finds: PublicProduct[]; setups: PublicSetup[]; /** What stands in for a room photo. */ board: PublicProduct[] }

/** The rooms worth opening, in the site's order. */
export function openRooms(products: readonly PublicProduct[], setups: readonly PublicSetup[]): RoomFinds[] {
  return ROOM_KEYS.map(key => {
    const finds = products.filter(p => roomsOf(p).includes(key)), own = setups.filter(s => s.room === key);
    return { key, finds, setups: own, board: finds.length ? finds : own.flatMap(s => findsIn(s, products).map(i => i.find)) };
  })
    .filter(r => r.setups.length || r.finds.length >= ROOM_FINDS);
}
