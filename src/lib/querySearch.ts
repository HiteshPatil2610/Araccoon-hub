import type { PublicProduct } from '../../shared/types';
import { TIER_LABELS, specKey, type Tier } from '../../shared/productFacts';
import { bandWithin } from '../../shared/priceBands';
import { BRAND_ALIASES, STRONG_BRANDS, TYPE_SYNONYMS } from './searchVocab';
import { editDistance } from './spellSuggest';

// Understands searches such as "I want a mouse under 2k but good brand" without any server:
// product type, a price limit, named brands, "good brand", and cheap / premium wording.
// Everything runs in the browser over the catalog the page already has.

export type ChipKind = 'type' | 'price' | 'brand' | 'knownBrand' | 'tier';
/** A part of the query that was understood, with where it sits in the text so it can be removed. */
export interface QueryChip { id: string; kind: ChipKind; label: string; spans: [number, number][] }

export interface ParsedQuery {
  types: string[]; // specKey of each product type asked for (any of them)
  priceMin: number | null;
  priceMax: number | null;
  brands: string[]; // specKey of every name of each brand asked for (any of them)
  knownBrand: boolean;
  tier: Tier | null; // ranks finds; never filters them out
  words: string[]; // everything else, each of which must appear in the find's text
  chips: QueryChip[];
  corrections: { from: string; to: string }[]; // misspelt types and brands read as the nearest real one
}

export interface SearchVocab {
  types: Map<string, { label: string; phrases: string[] }>; // by specKey of the type
  typePhrases: Map<string, string>; // specKey of a phrase -> type key
  brandNames: Map<string, { label: string; keys: string[] }>; // specKey of a name or alias -> brand
  strong: Map<string, Set<string>>; // type key -> brand keys with a strong name for it
  strongAny: Set<string>;
  knownWords: Set<string>; // words in the catalog's own text, which are never "corrected"
}

interface Token { word: string; key: string; raw: string; start: number; end: number; dashSuffix: boolean }

function tokenize(text: string): Token[] {
  const out: Token[] = [];
  for (const m of text.matchAll(/[<>]=?|[≤≥]|[^\s<>≤≥]+/g)) {
    // Preserve operators and standalone separators, including their original chip offsets.
    if (/^(?:[<>]=?|[≤≥–—-])$/.test(m[0])) {
      const word = m[0].replace('≤', '<=').replace('≥', '>=').replace(/[–—]/, '-');
      out.push({ word, key: '', raw: m[0], start: m.index, end: m.index + m[0].length, dashSuffix: false });
      continue;
    }
    const lead = m[0].match(/^[^\p{L}\p{N}₹<>]*/u)![0].length;
    const raw = m[0].slice(lead).replace(/[^\p{L}\p{N}+%]+$/u, '');
    if (!raw) continue;
    const word = raw.toLowerCase();
    out.push({ word, key: specKey(word), raw, start: m.index!, end: m.index! + m[0].length, dashSuffix: m[0].endsWith('/-') });
  }
  return out;
}

export function buildVocab(products: readonly (Pick<PublicProduct, 'productType' | 'brand'> & Partial<Pick<PublicProduct, 'title' | 'description' | 'specs'>>)[]): SearchVocab {
  const types = new Map<string, { label: string; phrases: string[] }>();
  const addType = (label: string, phrases: readonly string[]) => {
    const key = specKey(label);
    if (!key) return;
    const entry = types.get(key) ?? { label, phrases: [] };
    entry.phrases.push(...phrases);
    types.set(key, entry);
  };
  for (const [label, phrases] of Object.entries(TYPE_SYNONYMS)) addType(label, phrases);
  const aliases = new Set<string>();
  for (const entry of types.values()) for (const phrase of entry.phrases) aliases.add(specKey(phrase));
  // Types the owner uses that the vocabulary does not know yet still work, with a plain plural.
  for (const p of products) if (p.productType && !aliases.has(specKey(p.productType)) && !types.has(specKey(p.productType))) {
    addType(p.productType, [p.productType, p.productType + 's']);
  }
  const typePhrases = new Map<string, string>();
  for (const [key, { phrases }] of types) for (const phrase of [key, ...phrases]) typePhrases.set(specKey(phrase), key);

  const brandNames = new Map<string, { label: string; keys: string[] }>();
  const addBrand = (label: string, aliases: readonly string[] = []) => {
    const keys = [label, ...aliases].map(specKey).filter(Boolean);
    const existing = keys.map(k => brandNames.get(k)).find(Boolean);
    const entry = existing ?? { label, keys: [] };
    for (const k of keys) if (!entry.keys.includes(k)) entry.keys.push(k);
    for (const k of entry.keys) brandNames.set(k, entry);
  };
  for (const [label, aliases] of Object.entries(BRAND_ALIASES)) addBrand(label, aliases);
  for (const list of Object.values(STRONG_BRANDS)) for (const b of list) addBrand(b);
  for (const p of products) if (p.brand) addBrand(p.brand);

  const strong = new Map<string, Set<string>>();
  const strongAny = new Set<string>();
  for (const [type, list] of Object.entries(STRONG_BRANDS)) {
    const set = new Set<string>();
    for (const b of list) for (const k of brandNames.get(specKey(b))?.keys ?? []) { set.add(k); strongAny.add(k); }
    strong.set(specKey(type), set);
  }
  const knownWords = new Set<string>();
  for (const p of products) {
    const text = [p.title, p.description, ...(p.specs ?? []).flatMap(s => [s.name, s.value])].join(' ');
    for (const w of text.toLowerCase().match(/\p{L}+/gu) ?? []) knownWords.add(w);
  }
  return { types, typePhrases, brandNames, strong, strongAny, knownWords };
}

/**
 * The type or brand a misspelt word most likely meant ("mosue" → mouse, "logitec" → Logitech).
 * Cautious on purpose: same first letter, one slip in short words and two in long ones, and never
 * for a word that appears in the catalog or the search's own filler words ("house" stays house).
 */
function nearest(token: Token, vocab: SearchVocab): { kind: 'type' | 'brand'; key: string } | null {
  const w = token.key;
  if (w.length < 4 || !/^\p{L}+$/u.test(w) || STOPWORDS.has(w) || vocab.knownWords.has(w)) return null;
  const max = w.length <= 5 ? 1 : 2;
  let best: { kind: 'type' | 'brand'; key: string; d: number } | null = null;
  const consider = (kind: 'type' | 'brand', candidate: string, key: string) => {
    if (candidate[0] !== w[0] || candidate.length < 4) return;
    const d = editDistance(w, candidate, max);
    if (d <= max && (!best || d < best.d)) best = { kind, key, d };
  };
  for (const [phrase, type] of vocab.typePhrases) consider('type', phrase, type);
  for (const [name, brand] of vocab.brandNames) consider('brand', name, brand.keys[0]!);
  return best;
}

const MULTIPLIERS: Record<string, number> = { k: 1_000, thousand: 1_000, l: 100_000, lac: 100_000, lakh: 100_000, lakhs: 100_000 };
const CURRENCY = /^(₹|rs\.?|inr|rupees?)$/;
const NUMBER = /^(₹|rs\.?|inr)?(\d+(?:,\d{2,3})*(?:\.\d+)?)(k|thousand|lakhs?|lac|l|rs|rupees?|inr)?(\+)?$/;

/** currency: written with ₹, rs, inr, rupees or /-; scaled: written with k, thousand or lakh. */
interface Amount { value: number; end: number; currency: boolean; scaled: boolean; plus: boolean }

/** A rupee amount starting at token i ("2k", "₹1,500", "rs 1500", "2 thousand", "1500/-"). */
function amountAt(tokens: Token[], i: number): Amount | null {
  let j = i;
  let currency = false;
  if (tokens[j] && CURRENCY.test(tokens[j]!.word) && tokens[j + 1]) { currency = true; j++; }
  const t = tokens[j];
  const m = t?.word.match(NUMBER);
  if (!t || !m) return null;
  if (m[1] || t.dashSuffix) currency = true;
  let value = Number(m[2]!.replace(/,/g, ''));
  let end = j;
  let suffix = m[3];
  if (!suffix && tokens[j + 1] && /^(k|thousand|lakhs?|lac)$/.test(tokens[j + 1]!.word)) { suffix = tokens[j + 1]!.word; end = j + 1; }
  const scaled = Boolean(suffix && MULTIPLIERS[suffix]);
  if (suffix) { if (scaled) value *= MULTIPLIERS[suffix]!; else currency = true; }
  if (tokens[end + 1] && /^(rs\.?|rupees?|inr|only)$/.test(tokens[end + 1]!.word) && (tokens[end + 1]!.word !== 'only' || currency || scaled)) { currency = true; end++; }
  value = Math.round(value);
  if (!value || value > 10_000_000) return null;
  return { value, end, currency, scaled, plus: Boolean(m[4]) };
}

const phrases = (...list: string[]) => list.map(p => p.split(' ')).sort((a, b) => b.length - a.length);
const MAX_WORDS = phrases('under', 'below', 'less than', 'lesser than', 'within', 'max', 'maximum', 'upto', 'up to', 'budget', 'budget of', 'budget is',
  'not more than', 'no more than', 'till', 'around', 'about', 'cheaper than', 'in', '<', '<=');
const MIN_WORDS = phrases('above', 'over', 'more than', 'min', 'minimum', 'at least', 'atleast', 'starting', 'starting at', 'from', '>', '>=');
const AFTER_MAX = phrases('max', 'maximum', 'or less', 'or below', 'or under', 'and below', 'and under', 'budget', 'only');
const BUDGET_TAIL = phrases('budget', 'range', 'price range', 'price', 'rs budget');
const AFTER_MIN = phrases('or more', 'and above', 'or above', 'plus', 'onwards', '+');
const TIER_WORDS: [Tier, string[][]][] = [
  ['budget', phrases('cheap', 'cheapest', 'budget', 'affordable', 'inexpensive', 'low cost', 'low price', 'low budget', 'economical', 'pocket friendly', 'budget friendly')],
  ['value', phrases('value for money', 'best value', 'vfm', 'bang for buck', 'bang for the buck', 'mid range', 'midrange')],
  ['premium', phrases('premium', 'high end', 'highend', 'flagship', 'luxury', 'top end', 'top of the line', 'expensive')],
];
const BRAND_ADJECTIVES = new Set(['good', 'top', 'reputed', 'reputable', 'trusted', 'known', 'well', 'wellknown', 'popular', 'big', 'quality', 'best',
  'renowned', 'famous', 'reliable', 'premium', 'nice', 'great', 'decent', 'solid', 'major', 'leading', 'strong', 'proper', 'genuine', 'branded']);
const BRAND_NOUNS = new Set(['brand', 'brands', 'company', 'companies', 'make', 'maker', 'makers']);
// Brand names that are also everyday words count only when written with a capital ("Nothing earbuds").
const EVERYDAY_WORDS = new Set(['nothing', 'mi', 'ue']);
const STOPWORDS = new Set(('i im i\'m want wanna need needed looking look for a an the some something anything me my show find get buy give please pls plz with and ' +
  'but or that which is are of in on to good nice great best decent quality product products item items one ones price priced range rupees rs inr from by ' +
  'any around about can you should would like it its also too very really just only new recommend suggest suggestion options option brand brands ' +
  'under below within less than over above between is it\'s us we our who what whats where under-').split(/\s+/));

function matchPhrase(tokens: Token[], i: number, list: string[][]): number {
  for (const p of list) if (p.every((w, k) => tokens[i + k]?.word === w)) return p.length;
  return 0;
}

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export function parseQuery(text: string, vocab: SearchVocab): ParsedQuery {
  const tokens = tokenize(text.slice(0, 200));
  const used = new Array<boolean>(tokens.length).fill(false);
  const q: ParsedQuery = { types: [], priceMin: null, priceMax: null, brands: [], knownBrand: false, tier: null, words: [], chips: [], corrections: [] };
  const span = (from: number, to: number): [number, number] => [tokens[from]!.start, tokens[to]!.end];
  const take = (from: number, to: number) => { for (let k = from; k <= to; k++) used[k] = true; };
  const priceSpans: [number, number][] = [];
  const setPrice = (min: number | null, max: number | null, from: number, to: number) => {
    if (min !== null) q.priceMin = Math.max(q.priceMin ?? min, min);
    if (max !== null) q.priceMax = Math.min(q.priceMax ?? max, max);
    const previous = priceSpans.at(-1);
    const current = span(from, to);
    if (previous && /^\s*(?:and|,)\s*$/i.test(text.slice(previous[1], current[0]))) previous[1] = current[1];
    else priceSpans.push(current);
    take(from, to);
  };

  for (let i = 0; i < tokens.length; i++) {
    if (used[i]) continue;
    // Read both endpoints before "from" can consume just the first one.
    const prefix = tokens[i]!.word;
    const between = prefix === 'between';
    const first = amountAt(tokens, between || prefix === 'from' ? i + 1 : i);
    if (first) {
      const join = tokens[first.end + 1]?.word;
      const second = join === 'to' || join === '-' || (between && join === 'and')
        ? amountAt(tokens, first.end + 2) : null;
      if (second && (first.currency || first.scaled || second.currency || second.scaled ||
        (first.value >= 100 && second.value >= 100))) {
        const low = first.value < 100 && !first.currency && !first.scaled && second.scaled &&
          /k$/.test(tokens[second.end]!.word) ? first.value * 1000 : first.value;
        setPrice(Math.min(low, second.value), Math.max(low, second.value), i, second.end);
        i = second.end;
        continue;
      }
    }
    // "under 2k", "below ₹1,500", "more than 5000", "in 2k budget"
    for (const [list, isMax] of [[MAX_WORDS, true], [MIN_WORDS, false]] as const) {
      const len = matchPhrase(tokens, i, list);
      const a = len ? amountAt(tokens, i + len) : null;
      if (!a) continue;
      const tail = matchPhrase(tokens, a.end + 1, BUDGET_TAIL);
      // "in 4k" is a resolution and "about 50" a count; a currency, a "budget" after it, or (except
      // after "in") a "k" or a hundred-plus figure makes it a price.
      const loose = tokens[i]!.word === 'in' ? false : a.scaled || a.value >= 100;
      if (a.currency || tail || loose) {
        if (isMax) setPrice(null, a.value, i, a.end + tail); else setPrice(a.value, null, i, a.end + tail);
        i = a.end + tail;
        break;
      }
    }
    if (used[i]) continue;
    const a = between || prefix === 'from' ? null : first;
    if (a) {
      const priced = a.currency || a.scaled;
      // "2k max", "1500 rupees or less", "5k+", "2k budget"
      const maxLen = matchPhrase(tokens, a.end + 1, AFTER_MAX);
      const minLen = matchPhrase(tokens, a.end + 1, AFTER_MIN);
      if ((a.plus || minLen) && (priced || a.value >= 100)) { setPrice(a.value, null, i, a.end + minLen); i = a.end + minLen; continue; }
      if (maxLen && (priced || a.value >= 100)) { setPrice(null, a.value, i, a.end + maxLen); i = a.end + maxLen; continue; }
      // "₹1500 earbuds", "mouse 2000 rs": a figure written as money is a budget. "4k monitor" is not.
      if (a.currency) { setPrice(null, a.value, i, a.end); i = a.end; continue; }
    }
    // "range 1-2k" as one token: "1000-2000", "1k-3k"
    const range = tokens[i]!.word.match(/^(₹?[\d,.]+k?)[-–](₹?[\d,.]+k?)$/);
    if (range) {
      const lo = amountAt(tokenize(range[1]!), 0);
      const hi = amountAt(tokenize(range[2]!), 0);
      if (lo && hi && (lo.currency || lo.scaled || hi.currency || hi.scaled || hi.value >= 100)) {
        const hiValue = hi.value;
        const loValue = /k$/.test(range[2]!) && !/k$/.test(range[1]!) && lo.value < 100 ? lo.value * 1_000 : lo.value;
        setPrice(Math.min(loValue, hiValue), Math.max(loValue, hiValue), i, i);
        continue;
      }
    }
  }
  if (priceSpans.length) {
    const label = q.priceMin !== null && q.priceMax !== null ? `${rupees(q.priceMin)}–${rupees(q.priceMax)}`
      : q.priceMax !== null ? `Under ${rupees(q.priceMax)}` : `${rupees(q.priceMin!)} and up`;
    q.chips.push({ id: 'price', kind: 'price', label, spans: priceSpans });
  }

  for (let i = 0; i < tokens.length; i++) {
    if (used[i]) continue;
    // "good brand", "well known brands", "branded"
    if (tokens[i]!.word === 'branded') { q.knownBrand = true; addChip(q, 'knownBrand', 'knownBrand', 'Well-known brand', span(i, i)); take(i, i); continue; }
    let k = i;
    while (k < tokens.length && k - i < 3 && !used[k] && BRAND_ADJECTIVES.has(tokens[k]!.key)) k++;
    if (k > i && tokens[k] && !used[k] && BRAND_NOUNS.has(tokens[k]!.word)) {
      q.knownBrand = true;
      addChip(q, 'knownBrand', 'knownBrand', 'Well-known brand', span(i, k));
      take(i, k);
      i = k;
      continue;
    }
    // Product types and brands, longest phrase first ("mouse pad" before "mouse").
    let matched = false;
    for (let len = Math.min(3, tokens.length - i); len >= 1 && !matched; len--) {
      const slice = tokens.slice(i, i + len);
      if (slice.some((_, n) => used[i + n])) continue;
      const joined = slice.map(t => t.key).join('');
      const type = vocab.typePhrases.get(joined);
      if (type) {
        if (!q.types.includes(type)) q.types.push(type);
        addChip(q, 'type', `type:${type}`, vocab.types.get(type)!.label, span(i, i + len - 1));
        take(i, i + len - 1);
        i += len - 1;
        matched = true;
        break;
      }
      const brand = vocab.brandNames.get(joined);
      if (brand && !(len === 1 && EVERYDAY_WORDS.has(joined) && !/^\p{Lu}/u.test(slice[0]!.raw))) {
        for (const key of brand.keys) if (!q.brands.includes(key)) q.brands.push(key);
        addChip(q, 'brand', `brand:${brand.keys[0]}`, brand.label, span(i, i + len - 1));
        take(i, i + len - 1);
        i += len - 1;
        matched = true;
      }
    }
    if (matched) continue;
    const fix = nearest(tokens[i]!, vocab);
    if (fix?.kind === 'type') {
      if (!q.types.includes(fix.key)) q.types.push(fix.key);
      const label = vocab.types.get(fix.key)!.label;
      addChip(q, 'type', `type:${fix.key}`, label, span(i, i));
      q.corrections.push({ from: tokens[i]!.raw, to: label });
      take(i, i);
      continue;
    }
    if (fix?.kind === 'brand') {
      const brand = vocab.brandNames.get(fix.key)!;
      for (const key of brand.keys) if (!q.brands.includes(key)) q.brands.push(key);
      addChip(q, 'brand', `brand:${brand.keys[0]}`, brand.label, span(i, i));
      q.corrections.push({ from: tokens[i]!.raw, to: brand.label });
      take(i, i);
      continue;
    }
    for (const [tier, list] of TIER_WORDS) {
      const len = matchPhrase(tokens, i, list);
      if (!len) continue;
      q.tier ??= tier;
      addChip(q, 'tier', 'tier', `${TIER_LABELS[tier]} first`, span(i, i + len - 1));
      take(i, i + len - 1);
      i += len - 1;
      break;
    }
  }

  for (let i = 0; i < tokens.length; i++) {
    if (used[i]) continue;
    const word = tokens[i]!.word.replace(/[^\p{L}\p{N}%+.-]/gu, '');
    if (word && word !== '-' && !STOPWORDS.has(word)) q.words.push(word);
  }
  return q;
}

function addChip(q: ParsedQuery, kind: ChipKind, id: string, label: string, where: [number, number]) {
  const chip = q.chips.find(c => c.id === id);
  if (chip) chip.spans.push(where);
  else q.chips.push({ id, kind, label, spans: [where] });
}

/** The query text without the words behind one chip, so removing a chip edits what the visitor typed. */
export function removeChip(text: string, chip: QueryChip): string {
  let out = text;
  for (const [from, to] of [...chip.spans].sort((a, b) => b[0] - a[0])) out = out.slice(0, from) + out.slice(to);
  return out.replace(/\s+/g, ' ').replace(/^\s*(?:but|and|or|,)\s+|\s+(?:but|and|or|,)\s*$/gi, '').trim();
}

/** Whether the query asks for anything beyond plain words. */
export const isStructured = (q: ParsedQuery) => q.chips.length > 0;

export interface SearchRow { product: PublicProduct; keywords: string }

function wordMatches(keywords: string, word: string) {
  if (keywords.includes(word)) return true;
  // "lamps" finds "lamp"; "batteries" finds "battery".
  if (word.length > 3 && word.endsWith('ies')) return keywords.includes(word.slice(0, -3) + 'y');
  if (word.length > 3 && word.endsWith('s')) return keywords.includes(word.slice(0, -1));
  return false;
}

function isType(product: PublicProduct, types: string[], vocab: SearchVocab) {
  if (product.productType) {
    const key = specKey(product.productType);
    return types.includes(vocab.typePhrases.get(key) ?? key);
  }
  // A find without a product type can still match on its title ("… Wireless Mouse").
  const title = ` ${product.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ')} `;
  return types.some(t => {
    if (t === 'mouse') {
      if (/ mouse ?(?:pad|mat)s? /.test(title)) return false;
      // Older imports may have only a model name and formatted sensor facts.
      if (/\bsensor\b/i.test(product.description) && /\bDPI\b/i.test(product.description) &&
          /\b(?:tracking speed|report rate)\b/i.test(product.description)) return true;
    }
    return (vocab.types.get(t)?.phrases ?? []).some(p => title.includes(` ${p.toLowerCase()} `));
  });
}

export function isStrongBrand(product: PublicProduct, vocab: SearchVocab) {
  if (!product.brand) return false;
  const key = specKey(product.brand);
  const type = specKey(product.productType ?? '');
  const forType = vocab.strong.get(vocab.typePhrases.get(type) ?? type);
  return (forType ?? vocab.strongAny).has(key);
}

/**
 * The finds that meet every understood condition, with the asked-for tier first.
 * `unpriced` counts finds left out only because they have no price yet, so the page can say so.
 */
export function matchFinds<T extends SearchRow>(rows: readonly T[], q: ParsedQuery, vocab: SearchVocab): { rows: T[]; unpriced: number } {
  const priced = q.priceMin !== null || q.priceMax !== null;
  let unpriced = 0;
  const out = rows.filter(({ product, keywords }) => {
    if (q.types.length && !isType(product, q.types, vocab)) return false;
    if (q.brands.length && !(product.brand && q.brands.includes(specKey(product.brand)))) return false;
    if (q.knownBrand && !isStrongBrand(product, vocab)) return false;
    if (q.words.length && !q.words.every(w => wordMatches(keywords, w))) return false;
    if (priced) {
      if (!product.priceBand) { unpriced++; return false; }
      if (!bandWithin(product.priceBand, q.priceMin, q.priceMax)) return false;
    }
    return true;
  });
  if (q.tier) {
    const tier = q.tier;
    out.sort((a, b) => Number(b.product.tier === tier) - Number(a.product.tier === tier));
  }
  return { rows: out, unpriced };
}
