import type { PublicProduct } from './types';
import type { Tier } from './productFacts';
import { ROOM_KEYS, typeOf, type Room, type Shelf } from './shelves';

// Themed setups: drawn rooms whose places are filled by real finds of the right type. A place without a
// matching find stays part of the drawing and is listed as "still digging", so nothing is ever made up.

export interface SetupSlot {
  /** The place in the drawing (see src/lib/roomArt.ts); used once per setup. */
  key: string;
  name: string;
  types: readonly string[];
  step: 1 | 2 | 3;
  why: string;
  /** Where it is drawn on the 1600 x 900 scene: x, y, scale, vertical scale. */
  at: readonly [number, number, number, number];
  /** Where its point sits. */
  point: readonly [number, number];
}

export interface Setup {
  id: string;
  room: Room;
  title: string;
  line: string;
  /** Lights in the scene are daylight, not lamps. */
  daylight?: boolean;
  /** The tier shown first when several finds fit a place. */
  prefer?: Tier;
  rules: readonly (readonly [string, string])[];
  slots: readonly SetupSlot[];
}

export const STEPS = ['Start', 'Settle in', 'The lot'] as const;

const keyboard = { key: 'keys', name: 'Keyboard', types: ['Keyboard'], at: [525, 546, 1.75, .9], point: [549, 604] } as const;
const mouse = { key: 'mouse', name: 'Mouse', types: ['Mouse'], at: [975, 592, .55, .42], point: [1082, 612] } as const;
const mat = { key: 'mat', name: 'Mouse pad', types: ['Mouse pad'], at: [905, 511, 1.25, 1.25], point: [935, 664] } as const;
const screen = { key: 'screen', name: 'Screen', types: ['Monitor'], at: [580, 225, 2.2, 2.2], point: [985, 312] } as const;
const tray = { key: 'tray', name: 'Cable tray', types: ['Cable tray'], at: [670, 674, 1.3, .8], point: [800, 752] } as const;
const sound = { key: 'sound', name: 'Headphones', types: ['Headphones'] } as const;
const plant = { key: 'plant', name: 'Plant', types: ['Plant'] } as const;
const clip = { key: 'clip', name: 'Cable organiser', types: ['Cable organiser'] } as const;
const rug = { key: 'rug', name: 'Rug', types: ['Rug'] } as const;
const lamp = { key: 'light', name: 'Lamp', types: ['Lamp'] } as const;

export const SETUPS: readonly Setup[] = [
  {
    id: 'clean', room: 'desk', title: 'The clean desk', line: 'Daylight, one screen, no visible cables.', daylight: true, prefer: 'value',
    rules: [['One odd thing', 'A single plant gets noticed. Five small things look like clutter.'], ['Off the surface', 'Headphones hang and cables go under, so the desk stays free.'], ['Keep it short', 'A board without a number pad leaves the mouse closer to you.']],
    slots: [
      { ...screen, step: 1, why: 'Everything else is placed around the screen, so it goes in first.' },
      { ...keyboard, step: 1, why: 'Centre it on the screen, not on the desk.' },
      { ...mouse, step: 1, why: 'Level with the keyboard, so your arm stays put.' },
      { ...tray, step: 2, why: 'The part nobody sees that makes the rest look tidy.' },
      { ...sound, step: 2, at: [1180, 262, 1, 1], point: [1356, 330], why: 'Hang them up and the desk stays empty.' },
      { ...mat, step: 3, why: 'Marks the mouse area and keeps it still.' },
      { ...plant, step: 3, at: [355, 396, 1.15, 1.15], point: [542, 446], why: 'The one thing on the desk that does nothing. Keep it.' },
    ],
  },
  {
    id: 'heist', room: 'desk', title: 'Midnight heist', line: 'City lights, a red glow and a fast machine.', prefer: 'premium',
    rules: [['Light from behind', 'A glow behind the screen is easier on your eyes than a dark wall.'], ['One colour of light', 'Red everywhere looks planned. Every colour at once looks like a shop window.'], ['Show the machine', 'With a good graphics card, the case earns its place on the desk.']],
    slots: [
      { ...screen, step: 1, why: 'The window everything happens in.' },
      { key: 'tower', name: 'Graphics card', types: ['Graphics card'], step: 1, at: [300, 367, 1.35, 1.35], point: [528, 400], why: 'The part that decides how games look and run.' },
      { ...mouse, step: 1, why: 'The lighter it is, the less your hand works in a long session.' },
      { ...keyboard, step: 2, why: 'It has to stay put when things get tense.' },
      { ...sound, step: 2, at: [1180, 421, 1.05, 1.05], point: [1374, 480], why: 'Quiet for you, and quiet for everyone asleep.' },
      { ...mat, step: 3, why: 'Room to move without hitting the keyboard.' },
      { ...tray, step: 3, why: 'More power means more cables. Hide them.' },
    ],
  },
  {
    id: 'arcade', room: 'desk', title: 'Red arcade', line: 'Bright red, big pixels, no serious business.', prefer: 'value',
    rules: [['Paint does the work', 'One strong wall and black gear. Nothing else has to shout.'], ['Keep a toy in reach', 'A console on the desk gets played. One in a drawer does not.'], ['Repeat the red', 'Small red details tie everything to the wall.']],
    slots: [
      { key: 'game', name: 'Console', types: ['Game console'], step: 1, at: [380, 437, .95, .95], point: [522, 470], why: 'The reason the room exists.' },
      { ...screen, step: 1, why: 'For anything you plug in.' },
      { ...keyboard, step: 1, why: 'Black keys against all that red.' },
      { ...mouse, step: 2, why: 'For the games that need aim.' },
      { ...sound, step: 2, at: [1180, 180, 1.05, 1.05], point: [1378, 250], why: 'They look good on a hook against the red.' },
      { ...mat, step: 3, why: 'A dark block that keeps the desk grounded.' },
      { ...clip, step: 3, at: [1230, 471, .75, .75], point: [1372, 508], why: 'Somebody has to guard the chargers.' },
    ],
  },
  {
    id: 'den', room: 'desk', title: 'The raccoon den', line: 'Concrete, soft light and somewhere to read.', prefer: 'budget',
    rules: [['Texture before things', 'A rough wall makes a room feel finished with very little in it.'], ['Low light, two places', 'One lamp at eye level and one string above beat a ceiling light.'], ['Smaller screen', 'A tablet folds away, so the desk can go back to being a desk.']],
    slots: [
      { key: 'wall', name: 'Wall', types: ['Wallpaper'], step: 1, at: [420, 40, 3.8, 2.6], point: [1130, 104], why: 'It changes the room more than anything else here.' },
      { ...lamp, step: 1, at: [1150, 408, 1.15, 1.15], point: [1352, 470], why: 'Warm light at eye level.' },
      { key: 'screen', name: 'Screen', types: ['Tablet'], step: 1, at: [630, 314, 1.7, 1.7], point: [934, 392], why: 'Enough for reading, notes and a film.' },
      { ...keyboard, step: 2, why: 'Quiet keys for a quiet room.' },
      { ...sound, step: 2, at: [1230, 170, .95, .95], point: [1408, 236], why: 'For when the den is not quiet enough.' },
      { ...plant, step: 3, at: [345, 396, 1.15, 1.15], point: [532, 446], why: 'Something green against all that grey.' },
      { ...clip, step: 3, at: [1010, 640, .62, .62], point: [1132, 672], why: 'Every den needs a raccoon.' },
    ],
  },
  {
    id: 'sunday', room: 'living', title: 'Slow Sunday', line: 'Window light, one lamp and nowhere to be.', daylight: true,
    rules: [['Light at three heights', 'A window, a tall lamp and something low. The room feels bigger for it.'], ['One pattern', 'Let one thing be loud, and keep the sofa and the walls plain.'], ['A basket within reach', 'Tidying up should take ten seconds, not ten minutes.']],
    slots: [
      { ...rug, step: 1, at: [200, 494, 6, 2.8], point: [330, 830], why: 'It pulls the sofa and the table together, so it goes down first.' },
      { key: 'floor', name: 'Floor lamp', types: ['Floor lamp'], step: 1, at: [60, 150, 2.8, 2.8], point: [398, 338], why: 'Read without the ceiling light.' },
      { key: 'soft', name: 'Cushion', types: ['Cushion'], step: 1, at: [552, 408, 1.05, 1.05], point: [657, 513], why: 'The loud one. That is why the sofa is quiet.' },
      { key: 'basket', name: 'Basket', types: ['Basket'], step: 2, at: [1200, 571, 1.1, 1.1], point: [1310, 716], why: 'Blankets go in here when people come over.' },
      { key: 'table', name: 'Table top', types: ['Vase'], step: 2, at: [700, 597, 1, 1], point: [876, 700], why: 'Narrow enough to see each other across the table.' },
      { ...plant, step: 3, at: [1215, 372, .95, .95], point: [1398, 470], why: 'Put it where the sun lands.' },
    ],
  },
  {
    id: 'film', room: 'living', title: 'Film night', line: 'Lights down, screen up, phone away.',
    rules: [['Light the wall, not the room', 'A strip behind the screen is easier on your eyes than full dark.'], ['One small lamp', 'Enough to find the snacks. Not enough to reach the screen.'], ['A seat on the floor', 'Cushions turn a two-seat sofa into a room for six.']],
    slots: [
      { key: 'strip', name: 'Light strip', types: ['Light strip'], step: 1, at: [510, 155, 2.9, 1.9], point: [800, 172], why: 'It goes behind the screen, so all you see is the glow.' },
      { ...lamp, step: 1, at: [352, 402, 1.08, 1.08], point: [460, 398], why: 'Low and off to one side.' },
      { ...rug, step: 1, at: [200, 530, 6, 2.6], point: [330, 838], why: 'Half the seats are on the floor.' },
      { key: 'game', name: 'Console', types: ['Game console'], step: 2, at: [1052, 446, .81, .81], point: [1208, 520], why: 'For the part after the film.' },
      { ...sound, step: 2, at: [1240, 190, .95, .95], point: [1410, 268], why: 'For the second film, when everyone else is asleep.' },
      { key: 'soft', name: 'Cushion', types: ['Cushion'], step: 3, at: [1090, 612, 1.2, 1.1], point: [1210, 722], why: 'The best seat in the room.' },
    ],
  },
  {
    id: 'dusk', room: 'bedroom', title: 'Lights out', line: 'Soft light, clear floor, early night.',
    rules: [['One lamp, low down', 'Light below eye level tells you the day is over.'], ['Nothing on the floor', 'If it has a basket, it is not a mess.'], ['Bounce the window', 'A mirror facing the light makes mornings easier.']],
    slots: [
      { ...lamp, step: 1, at: [315, 386, 1, 1], point: [492, 474], why: 'Close enough to switch off without getting up.' },
      { key: 'soft', name: 'Cushion', types: ['Cushion'], step: 1, at: [810, 428, 1, 1], point: [910, 528], why: 'Makes the bed look made, even when it nearly is.' },
      { ...rug, step: 2, at: [140, 552, 6.6, 2.35], point: [300, 830], why: 'The first thing your feet meet in the morning.' },
      { key: 'mirror', name: 'Mirror', types: ['Mirror'], step: 2, at: [70, 100, 1.25, 1.25], point: [195, 225], why: 'It faces the window and hands the light back.' },
      { key: 'basket', name: 'Basket', types: ['Basket'], step: 3, at: [1318, 566, 1.25, 1.25], point: [1443, 726], why: 'For the clothes that live on the chair.' },
      { ...plant, name: 'On the sill', types: ['Plant', 'Vase'], step: 3, at: [1330, 226, .87, .87], point: [1500, 318], why: 'One thing on the sill. Not five.' },
    ],
  },
  {
    id: 'shelf', room: 'kitchen', title: 'The open shelf', line: 'Everything in sight, and it still looks tidy.', daylight: true,
    rules: [['Show the good ones', 'Jars and mugs on the shelf. Everything odd goes behind a door.'], ['Give the counter back', 'If it folds or leans, it does not take up space.'], ['Light under the shelf', 'You need it on the chopping board, not on the ceiling.']],
    slots: [
      { key: 'jars', name: 'Jars', types: ['Jar'], step: 1, at: [470, 126, 1.2, 1.2], point: [590, 256], why: 'Same lids, different insides. That is the whole trick.' },
      { key: 'dish', name: 'Dish rack', types: ['Dish rack'], step: 1, at: [960, 373, 1.35, 1.35], point: [1095, 510], why: 'Next to the sink, not in it.' },
      { key: 'mugs', name: 'Mugs', types: ['Mug'], step: 2, at: [820, 144, 1.1, 1.1], point: [932, 262], why: 'The ones you always use, where you always reach.' },
      { key: 'boards', name: 'Boards', types: ['Chopping board'], step: 2, at: [420, 366, 1.35, 1.35], point: [555, 500], why: 'Leaning, not lying down.' },
      { key: 'strip', name: 'Light strip', types: ['Light strip'], step: 3, at: [440, 346, 3.6, .08], point: [790, 356], why: 'Light where the knife is.' },
      { ...plant, name: 'By the window', types: ['Plant', 'Vase'], step: 3, at: [168, 396, 1.15, 1.15], point: [360, 492], why: 'The one thing here that is not useful.' },
    ],
  },
  {
    id: 'out', room: 'hall', title: 'Out the door', line: 'Shoes, keys, coat, gone.', daylight: true,
    rules: [['A home for every hand', 'Coat, bag, keys, shoes. Four things, four places.'], ['Low and open', 'If you have to lift a lid, the shoes stay on the floor.'], ['A last look', 'A mirror by the door saves a trip back upstairs.']],
    slots: [
      { key: 'hooks', name: 'Hooks', types: ['Hooks'], step: 1, at: [560, 120, 2.3, 2.3], point: [1000, 262], why: 'At shoulder height, where your arm already is.' },
      { key: 'shoes', name: 'Shoe rack', types: ['Shoe rack'], step: 1, at: [610, 442, 1.75, 1.75], point: [964, 690], why: 'Right where shoes come off.' },
      { ...rug, step: 2, at: [60, 610, 3.6, 1.9], point: [420, 802], why: 'Catches the rain before the floor does.' },
      { key: 'mirror', name: 'Mirror', types: ['Mirror'], step: 2, at: [1120, 74, 1.55, 1.55], point: [1275, 229], why: 'Teeth, hair, collar. Go.' },
      { key: 'box', name: 'Drawers', types: ['Drawer box'], step: 3, at: [1300, 353, .95, .95], point: [1395, 444], why: 'Keys in the top one, always.' },
      { ...lamp, step: 3, at: [1070, 351, .97, .97], point: [1108, 494], why: 'Left on low, so you never come home to the dark.' },
    ],
  },
];

export const setupById = (id: string | null | undefined) => SETUPS.find(s => s.id === id) ?? null;

/** The setup that shows a shelf off best, for the last card in its row. */
export const SETUP_FOR_SHELF: Partial<Record<Shelf, string>> = {
  screens: 'heist', keys: 'clean', sound: 'arcade', tidy: 'den', light: 'film', decor: 'sunday', storage: 'out', kitchen: 'shelf',
};

type Find = Pick<PublicProduct, 'id' | 'productType' | 'title' | 'description' | 'tier'>;
export interface Placed<T> { slot: SetupSlot; options: T[]; find: T | null }

/** Every place of a setup with the finds that fit it. `chosen` holds a visitor's own swaps (slot key to find id). */
export function fillSetup<T extends Find>(setup: Setup, finds: readonly T[], chosen: Record<string, string> = {}): Placed<T>[] {
  const turn = SETUPS.filter(s => s.room === setup.room).indexOf(setup);
  return setup.slots.map(slot => {
    const options = finds.filter(f => slot.types.includes(typeOf(f) ?? ''));
    // Setups in one room take turns through equal finds, so they do not all show the same one.
    const find = options.find(f => f.id === chosen[slot.key]) ?? options.find(f => setup.prefer && f.tier === setup.prefer) ?? options[turn % (options.length || 1)] ?? null;
    return { slot, options, find };
  });
}

/** With fewer real finds than this, a room looks unfinished and stays off the site. */
export const READY_FINDS = 3;

export function readySetups<T extends Find>(finds: readonly T[]): Setup[] {
  const types = new Set(finds.map(typeOf));
  return SETUPS.filter(s => s.slots.filter(slot => slot.types.some(t => types.has(t))).length >= READY_FINDS);
}

export const readyRooms = (ready: readonly Setup[]): Room[] => ROOM_KEYS.filter(room => ready.some(s => s.room === room));
export const setupsWith = (ready: readonly Setup[], find: Find) => ready.filter(s => s.slots.some(slot => slot.types.includes(typeOf(find) ?? '')));
