import type { PublicProduct } from './types';
import { descriptionParts, type ProductSpec } from './productCopy';
import { specKey } from './productFacts';

// How finds are organised. A find's product type decides its shelf, so every find is on exactly one.
// Rooms, tiers and tags cut across shelves: they filter finds and never sort them.
// Everything here is derived from fields the owner already has; nothing extra is stored.

export const AISLES = { desk: 'Desk & gaming', home: 'Around the home' } as const;
export type Aisle = keyof typeof AISLES;

export const ROOMS = {
  desk: { name: 'Desk', line: 'Work by day, games by night.', of: 'the desk' },
  living: { name: 'Living room', line: 'Where everyone ends up.', of: 'the living room' },
  bedroom: { name: 'Bedroom', line: 'Low light and nothing on the floor.', of: 'the bedroom' },
  kitchen: { name: 'Kitchen', line: 'Everything in reach, nothing in the way.', of: 'the kitchen' },
  hall: { name: 'Hallway', line: 'Shoes, keys, coat, out.', of: 'the hallway' },
} as const;
export type Room = keyof typeof ROOMS;
export const ROOM_KEYS = Object.keys(ROOMS) as Room[];
export const isRoom = (v: unknown): v is Room => typeof v === 'string' && Object.hasOwn(ROOMS, v);

export const SHELVES = {
  screens: { aisle: 'desk', name: 'Screens & play', line: 'Monitors, tablets, webcams and games.' },
  parts: { aisle: 'desk', name: 'PC parts', line: 'What goes inside the box.' },
  keys: { aisle: 'desk', name: 'Keyboards', line: 'What your fingers are on all day.' },
  mice: { aisle: 'desk', name: 'Mice', line: 'Mice, and the pads they run on.' },
  sound: { aisle: 'desk', name: 'Sound', line: 'For music, calls and shutting out the room.' },
  tidy: { aisle: 'desk', name: 'Tidy desk', line: 'For cables, crumbs and clutter.' },
  light: { aisle: 'home', name: 'Light', line: 'Lamps and glow, for any room.' },
  decor: { aisle: 'home', name: 'Decor', line: 'Green, texture and one loud thing.' },
  storage: { aisle: 'home', name: 'Storage', line: 'A place for the things on the floor.' },
  kitchen: { aisle: 'home', name: 'Kitchen', line: 'Good enough to leave out on the counter.' },
  // Only shown while something is on it: a type the list below does not know yet.
  odds: { aisle: 'home', name: 'Odd finds', line: 'Fits on no shelf. That is the point.' },
} as const satisfies Record<string, { aisle: Aisle; name: string; line: string }>;
export type Shelf = keyof typeof SHELVES;
export const SHELF_KEYS = Object.keys(SHELVES) as Shelf[];
export const isShelf = (v: unknown): v is Shelf => typeof v === 'string' && Object.hasOwn(SHELVES, v);

interface TypeInfo {
  shelf: Shelf;
  rooms: readonly Room[];
  plural: string;
  /** Other names an owner may type for the same thing. */
  aka?: readonly string[];
  /** Recognises the type in a title, for finds saved before product types existed. */
  title: RegExp;
}

// Order matters for titles: accessories come before the thing they are for ("mouse pad" before "mouse").
const TYPES: Record<string, TypeInfo> = {
  'Mouse pad': { shelf: 'mice', rooms: ['desk'], plural: 'Mouse pads', aka: ['Mouse mat', 'Desk mat', 'Desk pad'], title: /\b(?:mouse|desk)[\s-]*(?:pads?|mats?)\b/i },
  'Monitor arm': { shelf: 'tidy', rooms: ['desk'], plural: 'Arms & stands', aka: ['Monitor stand', 'Laptop stand', 'Stand'], title: /\b(?:monitor|screen|display|laptop|phone|tablet)\s+(?:arm|stand|mount|riser|bracket|holder)\b/i },
  'Cable tray': { shelf: 'tidy', rooms: ['desk'], plural: 'Cable trays', title: /\bcable\s+(?:management\s+)?tray\b/i },
  'Cable organiser': { shelf: 'tidy', rooms: ['desk'], plural: 'Cable organisers', aka: ['Cable organizer', 'Cable clip'], title: /\bcable\s+(?:management\s+)?(?:organi[sz]er|clips?|holder|ties|box|sleeve)\b/i },
  'Cleaning kit': { shelf: 'tidy', rooms: ['desk'], plural: 'Cleaning', aka: ['Cleaner', 'Cleaning'], title: /\bclean(?:er|ing)\b/i },
  'Light strip': { shelf: 'light', rooms: ['desk', 'living', 'kitchen'], plural: 'Light strips', aka: ['LED strip'], title: /\b(?:light|led)\s+strips?\b|\bstrip\s+lights?\b/i },
  'Floor lamp': { shelf: 'light', rooms: ['living', 'bedroom'], plural: 'Floor lamps', title: /\bfloor\s+lamps?\b/i },
  Lamp: { shelf: 'light', rooms: ['desk', 'living', 'bedroom', 'hall'], plural: 'Lamps', aka: ['Desk lamp', 'Table lamp', 'Bedside lamp', 'Night light'], title: /\b(?:lamps?|night\s?lights?)\b/i },
  Plant: { shelf: 'decor', rooms: ['desk', 'living', 'bedroom', 'kitchen'], plural: 'Plants', aka: ['Planter', 'Plant pot'], title: /\b(?:plants?|planters?|bonsai|succulents?)\b/i },
  Wallpaper: { shelf: 'decor', rooms: ['desk', 'living', 'bedroom'], plural: 'Wallpaper', title: /\bwallpapers?\b/i },
  Mirror: { shelf: 'decor', rooms: ['living', 'bedroom', 'hall'], plural: 'Mirrors', title: /\bmirrors?\b/i },
  Rug: { shelf: 'decor', rooms: ['living', 'bedroom', 'hall'], plural: 'Rugs', aka: ['Carpet', 'Doormat'], title: /\b(?:rugs?|carpets?|doormats?)\b/i },
  Cushion: { shelf: 'decor', rooms: ['living', 'bedroom'], plural: 'Cushions', aka: ['Pillow', 'Cushion cover'], title: /\b(?:cushions?|pillows?)\b/i },
  Vase: { shelf: 'decor', rooms: ['living', 'bedroom', 'kitchen'], plural: 'Vases', title: /\bvases?\b/i },
  'Shoe rack': { shelf: 'storage', rooms: ['hall'], plural: 'Shoe racks', title: /\bshoe\s+(?:racks?|stands?|shelf|cabinets?|organi[sz]ers?)\b/i },
  'Dish rack': { shelf: 'kitchen', rooms: ['kitchen'], plural: 'Dish racks', title: /\bdish\s+(?:racks?|drainers?)\b/i },
  'Chopping board': { shelf: 'kitchen', rooms: ['kitchen'], plural: 'Chopping boards', aka: ['Cutting board'], title: /\b(?:chopping|cutting)\s+boards?\b/i },
  Jar: { shelf: 'kitchen', rooms: ['kitchen'], plural: 'Jars', aka: ['Storage jar', 'Canister'], title: /\b(?:jars?|canisters?)\b/i },
  Mug: { shelf: 'kitchen', rooms: ['kitchen'], plural: 'Mugs', aka: ['Cup'], title: /\bmugs?\b/i },
  Hooks: { shelf: 'storage', rooms: ['hall'], plural: 'Hooks', aka: ['Hook', 'Coat rack', 'Key holder'], title: /\b(?:coat|wall|key|door)\s+(?:hooks?|racks?|hangers?|holders?)\b/i },
  'Drawer box': { shelf: 'storage', rooms: ['hall', 'desk'], plural: 'Drawer boxes', aka: ['Drawer organiser', 'Drawers'], title: /\bdrawers?\b/i },
  Basket: { shelf: 'storage', rooms: ['living', 'bedroom', 'hall'], plural: 'Baskets', aka: ['Storage box', 'Storage basket'], title: /\bbaskets?\b|\bstorage\s+(?:box|boxes|bins?)\b/i },
  'Power bank': { shelf: 'tidy', rooms: ['desk'], plural: 'Power banks', title: /\bpower\s?banks?\b/i },
  Charger: { shelf: 'tidy', rooms: ['desk'], plural: 'Chargers', aka: ['Charging station'], title: /\bchargers?\b|\bcharging\s+(?:station|dock|pad)\b/i },
  Webcam: { shelf: 'screens', rooms: ['desk'], plural: 'Webcams', title: /\bweb\s?cams?\b/i },
  'Graphics card': { shelf: 'parts', rooms: ['desk'], plural: 'Graphics cards', aka: ['GPU'], title: /\bgraphics\s+cards?\b|\bRTX\s?\d{4}\b/i },
  'Game console': { shelf: 'screens', rooms: ['desk', 'living'], plural: 'Game consoles', aka: ['Console', 'Handheld'], title: /\b(?:gam(?:e|ing)|retro|handheld)\s+(?:game\s+)?consoles?\b/i },
  Earbuds: { shelf: 'sound', rooms: ['desk', 'living'], plural: 'Earbuds', aka: ['Earphones'], title: /\b(?:earbuds?|earphones?)\b/i },
  Headphones: { shelf: 'sound', rooms: ['desk', 'living'], plural: 'Headphones', aka: ['Headphone', 'Headset'], title: /\b(?:headphones?|headsets?)\b/i },
  Speaker: { shelf: 'sound', rooms: ['desk', 'living', 'kitchen'], plural: 'Speakers', aka: ['Soundbar'], title: /\b(?:speakers?|soundbars?)\b/i },
  Keyboard: { shelf: 'keys', rooms: ['desk'], plural: 'Keyboards', title: /\bkeyboards?\b/i },
  Mouse: { shelf: 'mice', rooms: ['desk'], plural: 'Mice', title: /\b(?:mouse|mice)\b/i },
  Monitor: { shelf: 'screens', rooms: ['desk'], plural: 'Monitors', title: /\bmonitors?\b/i },
  Tablet: { shelf: 'screens', rooms: ['desk', 'living', 'bedroom'], plural: 'Tablets', title: /\b(?:tablets?|ipads?)\b/i },
};

/** Offered to the owner in the product editor. */
export const PRODUCT_TYPES = Object.keys(TYPES).sort((a, b) => a.localeCompare(b));

const byName = new Map(Object.entries(TYPES).flatMap(([name, t]) => [name, t.plural, ...(t.aka ?? [])].map(n => [specKey(n), name] as const)));
const known = (type: string | null) => (type ? byName.get(specKey(type)) : undefined);

type Typed = Pick<PublicProduct, 'productType' | 'title' | 'description'>;

/** The owner's product type, else one read from the title or a tell-tale set of facts. Null when neither says. */
export function typeOf(p: Typed): string | null {
  if (p.productType) return known(p.productType) ?? p.productType;
  for (const [name, t] of Object.entries(TYPES)) if (t.title.test(p.title)) return name;
  // Imports can hold only a model name; their facts still say what they are.
  if (/\bsensor\b/i.test(p.description) && /\bDPI\b/i.test(p.description) && /\b(?:tracking speed|report rate)\b/i.test(p.description)) return 'Mouse';
  if (/^display:.*\b(?:IPS|OLED|VA|QHD|FHD|UHD)\b/im.test(p.description) && /\brefresh rate\b/i.test(p.description)) return 'Monitor';
  return null;
}

export const typePlural = (type: string) => TYPES[known(type) ?? '']?.plural ?? type;

type Placed = Typed & Pick<PublicProduct, 'category'>;

export function shelfOf(p: Placed): Shelf {
  return TYPES[typeOf(p) ?? '']?.shelf ?? 'odds';
}

/** The rooms a find suits. A type nobody has listed yet falls back to the owner's category. */
export function roomsOf(p: Placed): readonly Room[] {
  const rooms = TYPES[typeOf(p) ?? '']?.rooms;
  if (rooms) return rooms;
  if (p.category === 'Home & Living') return ['living'];
  return p.category === 'Tech & Gadgets' || p.category === 'Desk & Office' ? ['desk'] : [];
}

/** Where a product type puts a find, for the hint in the product editor. Null for a type that is not listed. */
export function placeOfType(type: string): { shelf: Shelf; rooms: readonly Room[] } | null {
  const t = TYPES[known(type) ?? ''];
  return t ? { shelf: t.shelf, rooms: t.rooms } : null;
}

export const TAGS = ['Gaming', 'Wireless', 'Compact', 'No drilling'] as const;
export type Tag = typeof TAGS[number];
export const isTag = (v: unknown): v is Tag => typeof v === 'string' && (TAGS as readonly string[]).includes(v);

const NEGATED = /\b(?:not|no|without|isn['’]t|non)[\s-]+(?:\w+\s+)?$/i;
const says = (text: string, pattern: RegExp) => {
  const m = pattern.exec(text);
  return m !== null && !NEGATED.test(text.slice(0, m.index));
};

/** What a find is good for, only where its own text says so. */
export function tagsOf(p: Pick<PublicProduct, 'title' | 'description' | 'specs'>): Tag[] {
  const lines = [p.title, ...p.description.split('\n'), ...p.specs.map(s => `${s.name}: ${s.value}`)];
  const any = (pattern: RegExp) => lines.some(line => says(line, pattern));
  const out: Tag[] = [];
  if (any(/\bgaming\b/i)) out.push('Gaming');
  if (says(p.title, /\b(?:wireless|bluetooth)\b/i) || lines.some(l => /^(?:connect\w*|power)[^:]*:/i.test(l) && says(l, /\b(?:wireless|bluetooth|2\.4\s?ghz)\b/i))) out.push('Wireless');
  if (any(/\b(?:compact|pocket|foldable|folds? flat|fold-flat)\b/i)) out.push('Compact');
  if (any(/\b(?:no[\s-]drill\w*|self[\s-]adhesive|peel[\s-](?:and|&|n)[\s-]stick|stick-on)\b/i) || lines.some(l => /\bdrill[\s-]?free\b/i.test(l))) out.push('No drilling');
  return out;
}

const NOT_FACTS = /^(?:brand|feature \d+|special features?|recommended uses?.*|manufacturer|visual experience|included components|about this item)$/i;

/** Short facts to show beside a find: the owner's specs, else the labelled lines of its description. */
export function factsOf(p: Pick<PublicProduct, 'description' | 'specs'>): ProductSpec[] {
  if (p.specs.length) return p.specs;
  return descriptionParts(p.description).flatMap(({ label, value }) =>
    label && label.length <= 32 && value.length <= 60 && !NOT_FACTS.test(label) ? [{ name: label, value }] : []);
}

export interface Size { width: number; height: number; flat: boolean }

/** Width and height in centimetres, when the facts state them plainly. Three-number sizes are skipped: their order is anyone's guess. */
export function sizeOf(p: Typed & Pick<PublicProduct, 'specs'>): Size | null {
  const facts = factsOf(p);
  const unit = (u: string | undefined) => (/^m{2}$/i.test(u ?? '') ? .1 : /^in/i.test(u ?? '') || u === '"' || u === '″' ? 2.54 : 1);
  const one = (pattern: RegExp) => {
    const m = /^(\d+(?:\.\d+)?)\s*(cm|mm|in(?:ch(?:es)?)?|"|″)/i.exec(facts.find(f => pattern.test(f.name))?.value ?? '');
    return m ? Number(m[1]) * unit(m[2]) : null;
  };
  let width = one(/^(?:item |product )?width$/i), height = one(/^(?:item |product )?height$/i);
  if (width === null || height === null) {
    const m = /^(\d+(?:\.\d+)?)\s*(?:cm|mm)?\s*[x×]\s*(\d+(?:\.\d+)?)\s*(cm|mm)(?!\s*[x×])/i.exec(facts.find(f => /^(?:size|dimensions?)$/i.test(f.name))?.value ?? '');
    if (!m) return null;
    width = Number(m[1]) * unit(m[3]);
    height = Number(m[2]) * unit(m[3]);
  }
  if (Math.min(width, height) < 3 || Math.max(width, height) > 400) return null;
  const type = typeOf(p);
  return { width: Math.round(width * 10) / 10, height: Math.round(height * 10) / 10, flat: type === 'Rug' || type === 'Mouse pad' || type === 'Wallpaper' };
}
