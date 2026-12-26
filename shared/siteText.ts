// Short storefront copy the owner can edit in the hub. Each key has a built-in
// default, so a required slot is never empty: a missing or reset value falls
// back to the default below. Optional slots (the announcement) default to empty,
// which hides them. Keys are letters only (the site_text table enforces it).
import { DEFAULT_HOME_LAYOUT } from './homeLayout';
import { ROOMS, SHELVES, type Room, type Shelf } from './shelves';

export const SITE_TEXT_GROUPS = ['Home page', 'Browse page', 'Setups page', 'Rooms page', 'Help me choose page', 'Shelf names', 'Room names', 'Pet', 'Announcement', 'Footer', 'Search results'] as const;
export type SiteTextGroup = typeof SITE_TEXT_GROUPS[number];

type Field = {
  group: SiteTextGroup;
  label: string;
  help: string;
  max: number;
  multiline: boolean;
  default: string;
  /** Optional slots may be left empty; empty hides them on the site. */
  optional?: boolean;
  /** A link: a site path such as /articles or a full https:// address. */
  link?: boolean;
  /** An email address. */
  email?: boolean;
  /** The home page order: edited with its own controls, not as text. */
  layout?: boolean;
};

// Every shelf and room has a name and one line, so the owner can rename them all.
type PlaceKey = `${`shelf${Capitalize<Shelf>}` | `room${Capitalize<Room>}`}${'' | 'Line'}`;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const placeFields = (kind: 'shelf' | 'room', group: SiteTextGroup, places: Record<string, { name: string; line: string }>) =>
  Object.entries(places).flatMap(([key, { name, line }]): [string, Field][] => [
    [`${kind}${cap(key)}`, { group, label: `${name}: name`, help: `What the ${name} ${kind} is called everywhere on the site.`, max: 24, multiline: false, default: name }],
    [`${kind}${cap(key)}Line`, { group, label: `${name}: line`, help: 'The short line under its name.', max: 90, multiline: false, default: line }],
  ]);
const PLACE_FIELDS = Object.fromEntries([...placeFields('shelf', 'Shelf names', SHELVES), ...placeFields('room', 'Room names', ROOMS)]) as Record<PlaceKey, Field>;

const short = (group: SiteTextGroup, label: string, help: string, text: string, max = 40) => ({ group, label, help, max, multiline: false, default: text }) satisfies Field;

export const SITE_TEXT_FIELDS = {
  announcement: {
    group: 'Announcement',
    label: 'Announcement',
    help: 'A short message in a banner at the bottom of the storefront and journal, e.g. "Prime Day picks are live". Leave empty to hide the banner.',
    max: 120,
    multiline: false,
    default: '',
    optional: true,
  },
  announcementLink: {
    group: 'Announcement',
    label: 'Announcement link',
    help: 'Optional. Where the banner goes when clicked: a page on this site such as /articles, or a full https:// address.',
    max: 200,
    multiline: false,
    default: '',
    optional: true,
    link: true,
  },
  heroLineA: {
    group: 'Home page',
    label: 'Hero tagline 1',
    help: 'First short line left of "Hub" in the hero.',
    max: 24,
    multiline: false,
    default: 'Desk gear.',
  },
  heroLineB: {
    group: 'Home page',
    label: 'Hero tagline 2',
    help: 'Second line left of "Hub".',
    max: 24,
    multiline: false,
    default: 'Daily tech.',
  },
  heroLineC: {
    group: 'Home page',
    label: 'Hero tagline 3',
    help: 'First line right of "Hub".',
    max: 24,
    multiline: false,
    default: 'Useful home finds.',
  },
  heroLineD: {
    group: 'Home page',
    label: 'Hero tagline 4',
    help: 'Second line right of "Hub".',
    max: 24,
    multiline: false,
    default: 'Odd little upgrades.',
  },
  scoutHello: {
    group: 'Pet', label: 'Pet greeting', help: 'Speech bubble when the pet waves. Use {name} for its nickname.',
    max: 24, multiline: false, default: 'Hello!',
  },
  scoutPrompt: {
    group: 'Pet', label: 'Pet search prompt', help: 'Opening question in the search panel. Use {name} for the pet’s nickname.',
    max: 100, multiline: false, default: 'I’m {name}! What can I find for you?',
  },
  heroBlurb: {
    group: 'Home page',
    label: 'Hero introduction',
    help: 'Short introduction beside the hero mascot.',
    max: 220,
    multiline: true,
    default: 'Handpicked gear for your desk, home and everyday life.',
  },
  emptyCatalog: {
    group: 'Home page',
    label: 'Empty catalog message',
    help: 'The heading shown in the catalog when no products are published yet.',
    max: 60,
    multiline: false,
    default: 'New finds are on the way.',
  },
  homeSections: { group: 'Home page', label: 'Home page order', help: '', max: 200, multiline: false, default: DEFAULT_HOME_LAYOUT, layout: true },
  homeFindsTitle: short('Home page', 'Finds heading', 'Above the search box and shelves.', 'What are you after?'),
  homeSetupsTitle: short('Home page', 'Setups heading', 'Above your setups.', 'Start with a setup'),
  homeCollectionsTitle: short('Home page', 'Collections heading', 'Above your collections.', 'Collections'),
  homeLevelsTitle: short('Home page', 'Levels heading', 'Above the budget, value and premium comparison.', 'How far will you go?'),
  homeAskTitle: short('Home page', 'Help me choose heading', 'On the crimson band.', 'Not sure? Dig.'),
  homeAskLine: short('Home page', 'Help me choose line', 'Under that heading.', 'Answer a few questions and we will empty the box with you.', 120),
  homeJournalTitle: short('Home page', 'Journal heading', 'Above your latest articles.', 'From the journal'),
  browseTitle: short('Browse page', 'Heading', 'At the top of Browse when no shelf is open.', 'All finds'),
  setupsTitle: short('Setups page', 'Heading', 'At the top of the setups page.', 'Setups'),
  setupsLine: short('Setups page', 'Line', 'Under the heading.', 'Rooms put together one find at a time. Open one to see what is in it.', 160),
  roomsTitle: short('Rooms page', 'Heading', 'At the top of the rooms page.', 'Shop by room'),
  roomsLine: short('Rooms page', 'Line', 'Under the heading.', 'Pick a room and see the finds that suit it.', 160),
  finderLine: short('Help me choose page', 'Opening line', 'Small text above the first question.', 'A few taps, one good find', 60),
  ...PLACE_FIELDS,
  footerIdea: {
    group: 'Footer',
    label: 'Footer: the idea',
    help: 'One line about the site, in the footer.',
    max: 160,
    multiline: true,
    default: 'A curated shelf of useful desk gear, everyday tech and home finds, each picked by hand.',
  },
  privacyEmail: {
    group: 'Footer',
    label: 'Privacy page: contact email',
    help: 'Shown to everyone on the Privacy page, so use an address you are happy to make public. Leave empty to hide it.',
    max: 120,
    multiline: false,
    default: '',
    optional: true,
    email: true,
  },
  seoTitle: {
    group: 'Search results',
    label: 'Search title',
    help: 'The home page title in search results and browser tabs. About 60 characters.',
    max: 70,
    multiline: false,
    default: 'Desk gear, gadgets & home finds | Raccoon Hub',
  },
  seoDescription: {
    group: 'Search results',
    label: 'Search description',
    help: 'The summary under the title in search results and link previews. About 150 characters.',
    max: 160,
    multiline: true,
    default: 'Browse practical desk gear, everyday tech and useful home finds picked by Raccoon Hub. Compare details, then shop on Amazon.',
  },
} as const satisfies Record<string, Field>;

export type SiteTextKey = keyof typeof SITE_TEXT_FIELDS;
export type SiteText = Record<SiteTextKey, string>;

export const SITE_TEXT_KEYS = Object.keys(SITE_TEXT_FIELDS) as SiteTextKey[];

export const DEFAULT_SITE_TEXT = Object.fromEntries(
  SITE_TEXT_KEYS.map(k => [k, SITE_TEXT_FIELDS[k].default]),
) as SiteText;

export const isSiteTextKey = (key: string): key is SiteTextKey => Object.hasOwn(SITE_TEXT_FIELDS, key);

/** The field definition with the optional flags visible to TypeScript. */
export const siteTextField = (key: SiteTextKey): Field => SITE_TEXT_FIELDS[key];

/** Stored values over defaults; unknown keys and blank values are ignored. */
export function mergeSiteText(stored: Record<string, string>): SiteText {
  const out = { ...DEFAULT_SITE_TEXT };
  for (const [key, value] of Object.entries(stored)) {
    if (isSiteTextKey(key) && value.trim()) out[key] = value;
  }
  return out;
}

/** The owner's names for shelves and rooms. */
export const shelfText = (text: SiteText, key: Shelf) => ({ name: text[`shelf${cap(key)}` as PlaceKey], line: text[`shelf${cap(key)}Line` as PlaceKey] });
export const roomText = (text: SiteText, key: Room) => {
  const name = text[`room${cap(key)}` as PlaceKey];
  return { name, line: text[`room${cap(key)}Line` as PlaceKey], of: `the ${name.toLowerCase()}` };
};

export type SiteTextPatch = Partial<Record<SiteTextKey, string | null>>;

export interface SiteTextState {
  values: SiteText;
  /** Keys the owner has changed from the default. */
  customized: SiteTextKey[];
  updatedAt: string | null;
}
