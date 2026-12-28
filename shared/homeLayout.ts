// The order of the home page's sections and which are hidden, kept as one line of site text: "finds,setups,-levels".
export const HOME_SECTIONS = {
  setups: { name: 'Setups', about: 'Your first setup with interactive markers, then the next three. Shows once a setup is published.' },
  finds: { name: 'Search and shelves', about: 'The search box, your shelves and a few finds from each. Always shown.' },
  collections: { name: 'Collections', about: 'Up to three published collections.' },
  levels: { name: 'Budget, value or premium', about: 'One kind of thing at each level. Shows once two finds of the same type have different tiers.' },
  ask: { name: 'Help me choose', about: 'The crimson band that leads to the finder.' },
  journal: { name: 'Journal', about: 'Your latest three articles.' },
} as const;
export type HomeSection = keyof typeof HOME_SECTIONS;
export interface HomePlace { key: HomeSection; on: boolean }
const KEYS = Object.keys(HOME_SECTIONS) as HomeSection[];
export const DEFAULT_HOME_LAYOUT = KEYS.join(',');

const isSection = (v: string): v is HomeSection => Object.hasOwn(HOME_SECTIONS, v);

/** Reads a saved layout. Unknown and repeated names are dropped, and sections it does not mention follow in their usual order. */
export function parseHomeLayout(value: string): HomePlace[] {
  const out: HomePlace[] = [];
  for (const part of value.split(',')) {
    const key = part.trim().replace(/^-/, '');
    if (isSection(key) && !out.some(p => p.key === key)) out.push({ key, on: key === 'finds' || !part.trim().startsWith('-') });
  }
  return [...out, ...KEYS.filter(key => !out.some(p => p.key === key)).map(key => ({ key, on: true }))];
}

export const formatHomeLayout = (places: readonly HomePlace[]) => places.map(p => `${p.on ? '' : '-'}${p.key}`).join(',');
export const isHomeLayout = (value: string) => formatHomeLayout(parseHomeLayout(value)) === value;
