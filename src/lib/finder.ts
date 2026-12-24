import type { PublicProduct } from '../../shared/types';
import { TIER_LABELS, TIERS, isTier } from '../../shared/productFacts';
import { DEFAULT_SITE_TEXT, roomText, shelfText, type SiteText } from '../../shared/siteText';
import { ROOM_KEYS, SHELF_KEYS, TAGS, isRoom, isShelf, roomsOf, shelfOf, tagsOf, typePlural, type Tag } from '../../shared/shelves';

// "Help me choose": each question is built from the finds still in the box and skipped when it would not
// narrow anything, so no answer ever leads to an empty box. The answers live in the address.

export const QUESTIONS = ['room', 'shelf', 'type', 'tier', 'tag'] as const;
export type QuestionKey = typeof QUESTIONS[number];
export interface Answer { key: QuestionKey; value: string }
export interface Option { value: string; label: string; line: string; count: number }
export interface Question { key: QuestionKey; title: string; any: string; options: Option[] }

export const ANY = 'any';
export const MAX_ANSWERS = 4;

const COPY: Record<QuestionKey, { title: string; any: string }> = {
  room: { title: 'Where is it going?', any: 'Anywhere' },
  shelf: { title: 'What are you after?', any: 'Anything' },
  type: { title: 'Which kind?', any: 'Any of these' },
  tier: { title: 'How far will you go?', any: 'No preference' },
  tag: { title: 'Must it be one of these?', any: 'None of them matter' },
};
const TIER_COPY = { budget: ['Keep it simple', 'Does the basics'], value: ['The sensible middle', 'Most of the good parts'], premium: ['All the way', 'The top pick here'] } as const;
const TAG_COPY: Record<Tag, string> = { Gaming: 'Made with games in mind', Wireless: 'No cable to manage', Compact: 'Takes little space', 'No drilling': 'Fine in a rented home' };

const has = (p: PublicProduct, { key, value }: Answer): boolean => value === ANY
  || (key === 'room' ? isRoom(value) && roomsOf(p).includes(value)
    : key === 'shelf' ? shelfOf(p) === value
    : key === 'type' ? p.productType === value
    : key === 'tier' ? p.tier === value
    : (tagsOf(p) as string[]).includes(value));

export const applyAnswers = (finds: readonly PublicProduct[], answers: readonly Answer[]) => finds.filter(p => answers.every(a => has(p, a)));

/** Answers from an address, in its order. Unknown values, repeats and any that would empty the box are dropped. */
export function parseAnswers(params: URLSearchParams, finds: readonly PublicProduct[]): Answer[] {
  const out: Answer[] = [];
  for (const [key, value] of params) {
    if (!(QUESTIONS as readonly string[]).includes(key) || out.some(a => a.key === key) || out.length === MAX_ANSWERS) continue;
    const answer = { key: key as QuestionKey, value };
    if (applyAnswers(finds, [...out, answer]).length) out.push(answer);
  }
  return out;
}

export function answerLabel({ key, value }: Answer, text: SiteText = DEFAULT_SITE_TEXT): string {
  if (value === ANY) return COPY[key].any;
  if (key === 'room' && isRoom(value)) return roomText(text, value).name;
  if (key === 'shelf' && isShelf(value)) return shelfText(text, value).name;
  if (key === 'type') return typePlural(value);
  return key === 'tier' && isTier(value) ? TIER_LABELS[value] : value;
}

function optionsFor(key: QuestionKey, pool: readonly PublicProduct[], text: SiteText): Omit<Option, 'count'>[] {
  if (key === 'room') return ROOM_KEYS.map(value => ({ value, label: roomText(text, value).name, line: roomText(text, value).line }));
  if (key === 'shelf') return SHELF_KEYS.map(value => ({ value, label: shelfText(text, value).name, line: shelfText(text, value).line }));
  if (key === 'type') return [...new Set(pool.flatMap(p => p.productType ?? []))].map(value => ({ value, label: typePlural(value), line: '' }));
  if (key === 'tier') return TIERS.map(value => ({ value, label: TIER_COPY[value][0], line: TIER_COPY[value][1] }));
  return TAGS.map(value => ({ value, label: value === 'Gaming' ? 'Good for gaming' : value, line: TAG_COPY[value] }));
}

/** The next question worth asking, or null when the box cannot be narrowed further. */
export function nextQuestion(finds: readonly PublicProduct[], answers: readonly Answer[], text: SiteText = DEFAULT_SITE_TEXT): Question | null {
  const pool = applyAnswers(finds, answers);
  if (pool.length < 2 || answers.length >= MAX_ANSWERS) return null;
  for (const key of QUESTIONS) {
    if (answers.some(a => a.key === key)) continue;
    // Someone open to any shelf is not choosing between mice and mugs.
    if (key === 'type' && answers.some(a => a.key === 'shelf' && a.value === ANY)) continue;
    const options = optionsFor(key, pool, text).map(o => ({ ...o, count: applyAnswers(pool, [{ key, value: o.value }]).length })).filter(o => o.count);
    // An answer that fits everything stays on offer when others narrow the box: leaving "Desk" out would look like a mistake.
    if (options.some(o => o.count < pool.length)) return { key, ...COPY[key], options: key === 'tag' ? options.filter(o => o.count < pool.length) : options };
  }
  return null;
}
