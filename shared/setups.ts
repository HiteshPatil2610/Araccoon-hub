import type { Room } from './shelves';

// Themed setups: the owner's own rooms. Each has a photo, some words and the finds in it, all edited in the owner
// hub. A find may be marked on the photo with a point; without one it is simply listed.

export type SetupStatus = 'draft' | 'published';
export const MAX_SETUP_FINDS = 20;

export interface SetupItem {
  productId: string;
  /** Where the find is on the photo, in percent from the left and top. Null: listed without a point. */
  x: number | null;
  y: number | null;
  /** The owner's few words on why it is here. */
  note: string;
}

/** What visitors get: published setups with at least one published find. */
export interface PublicSetup {
  id: string;
  slug: string;
  title: string;
  line: string;
  story: string;
  room: Room;
  /** Null: the page shows the finds' own photos instead. */
  photoUrl: string | null;
  photoAlt: string;
  items: SetupItem[];
}

/** Full record for the owner hub; items may include unpublished finds. */
export interface Setup extends PublicSetup {
  photoPublicId: string | null;
  status: SetupStatus;
  sortOrder: number;
  updatedAt: string;
}

export const setupPath = (slug: string) => `/setups/${slug}`;

export interface PlacedFind<T> extends Omit<SetupItem, 'productId'> { find: T }

/** A setup's finds in the owner's order. Finds the catalog no longer has are left out. */
export function findsIn<T extends { id: string }>(setup: Pick<PublicSetup, 'items'>, catalog: readonly T[]): PlacedFind<T>[] {
  const byId = new Map(catalog.map(p => [p.id, p]));
  return setup.items.flatMap(({ productId, ...place }) => { const find = byId.get(productId); return find ? [{ ...place, find }] : []; });
}

export const setupsWith = <T extends Pick<PublicSetup, 'items'>>(setups: readonly T[], productId: string): T[] => setups.filter(s => s.items.some(i => i.productId === productId));

/** Starting points for the hub's "New setup": words and the kinds of finds to look for. Never shown to visitors by themselves. */
export interface SetupIdea { title: string; line: string; room: Room; types: readonly string[] }
export const SETUP_IDEAS: readonly SetupIdea[] = [
  { title: 'The clean desk', line: 'Daylight, one screen, no visible cables.', room: 'desk', types: ['Monitor', 'Keyboard', 'Mouse', 'Mouse pad', 'Cable tray', 'Plant'] },
  { title: 'Midnight heist', line: 'Lights down, a red glow and a fast machine.', room: 'desk', types: ['Monitor', 'Graphics card', 'Keyboard', 'Mouse', 'Headphones'] },
  { title: 'Slow Sunday', line: 'Window light, one lamp and nowhere to be.', room: 'living', types: ['Rug', 'Floor lamp', 'Cushion', 'Basket', 'Vase', 'Plant'] },
  { title: 'Film night', line: 'Lights down, screen up, phone away.', room: 'living', types: ['Light strip', 'Lamp', 'Speaker', 'Game console', 'Cushion'] },
  { title: 'Lights out', line: 'Soft light, clear floor, early night.', room: 'bedroom', types: ['Lamp', 'Cushion', 'Rug', 'Mirror', 'Basket'] },
  { title: 'The open shelf', line: 'Everything in sight, and it still looks tidy.', room: 'kitchen', types: ['Jar', 'Mug', 'Dish rack', 'Chopping board'] },
  { title: 'Out the door', line: 'Shoes, keys, coat, gone.', room: 'hall', types: ['Hooks', 'Shoe rack', 'Mirror', 'Drawer box', 'Rug'] },
];
