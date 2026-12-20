import type { PublicProduct } from '../../shared/types';
import type { SearchVocab } from './querySearch';

// Word suggestions for the search box while the visitor types: completions of the word at the
// caret ("keyb" → keyboard) and corrections of a misspelling ("mosue" → mouse). The words come
// from the search vocabulary and the catalog itself, so a suggestion always means something here.

/** Optimal string alignment distance: insertions, deletions, substitutions and swapped neighbours. */
export function editDistance(a: string, b: string, max = Infinity): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const rows: number[][] = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(rows[i - 1]![j]! + 1, row[j - 1]! + 1, rows[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, rows[i - 2]![j - 2]! + 1);
      row.push(d);
      best = Math.min(best, d);
    }
    if (best > max) return max + 1;
    rows.push(row);
  }
  return rows[a.length]![b.length]!;
}

export interface SpellEntry { text: string; key: string; weight: number }
export type SpellDictionary = SpellEntry[];
export interface Suggestion { text: string; kind: 'complete' | 'fix' }

// Words people use in this kind of search, so they are completed and corrected too.
const QUERY_WORDS = ['under', 'below', 'between', 'above', 'within', 'good brand', 'branded', 'cheap', 'premium', 'budget', 'value for money',
  'wireless', 'bluetooth', 'gaming', 'rechargeable', 'noise cancelling', 'ergonomic', 'portable', 'silent', 'mechanical'];
const SKIP = new Set(['with', 'that', 'this', 'from', 'your', 'have', 'will', 'into', 'more', 'than', 'they', 'when', 'what', 'over', 'also', 'only', 'just', 'each', 'very']);

export function buildDictionary(vocab: SearchVocab, products: readonly Pick<PublicProduct, 'title' | 'description' | 'specs'>[]): SpellDictionary {
  const entries = new Map<string, SpellEntry>();
  const add = (text: string, weight: number) => {
    const key = text.toLowerCase().trim();
    if (key.length < 2) return;
    const entry = entries.get(key);
    if (entry) entry.weight = Math.max(entry.weight, weight) + 0.01; // seen again: a little more likely
    else entries.set(key, { text, key, weight });
  };
  for (const { label, phrases } of vocab.types.values()) {
    add(label.toLowerCase(), 5);
    // Only multi-word names ("power bank"): single-word synonyms are plurals and slang ("keyboards",
    // "keeb") that the search understands anyway but would only crowd the list.
    for (const p of phrases) if (p.includes(' ')) add(p.toLowerCase(), 4);
  }
  for (const { label } of new Set(vocab.brandNames.values())) add(label, 4);
  for (const w of QUERY_WORDS) add(w, 3);
  for (const p of products) {
    const text = `${p.title} ${p.description} ${p.specs.map(s => s.value).join(' ')}`.toLowerCase();
    for (const word of text.match(/\p{L}{4,}/gu) ?? []) if (!SKIP.has(word)) add(word, 1);
  }
  return [...entries.values()];
}

/** The word under the caret: letters only, so prices and numbers are left alone. */
export function wordAt(text: string, caret: number): { word: string; start: number; end: number } | null {
  let start = caret;
  while (start > 0 && /[\p{L}'-]/u.test(text[start - 1]!)) start--;
  let end = caret;
  while (end < text.length && /[\p{L}'-]/u.test(text[end]!)) end++;
  const word = text.slice(start, end);
  // A word glued to digits ("2k", "4k") is a number, not a word to spell.
  if (!word || /\d/.test(text[start - 1] ?? '') || /\d/.test(text[end] ?? '')) return null;
  return { word, start, end };
}

export function suggest(word: string, dict: SpellDictionary, limit = 5): Suggestion[] {
  const w = word.toLowerCase();
  if (w.length < 2) return [];
  const known = dict.some(e => e.key === w);
  const complete = dict.filter(e => e.key.length > w.length && e.key.startsWith(w))
    .sort((a, b) => b.weight - a.weight || a.key.length - b.key.length).slice(0, limit)
    .map(e => ({ entry: e, score: e.weight * 10 - e.key.length / 10 }));
  const fixes: { entry: SpellEntry; d: number }[] = [];
  if (w.length >= 3) {
    const max = w.length <= 4 ? 1 : 2;
    for (const e of dict) {
      if (e.key === w || e.key.startsWith(w) || e.key[0] !== w[0]) continue;
      // Compared whole and against the same length of the entry, so a half-typed misspelling ("kyeb") still finds "keyboard".
      const whole = editDistance(w, e.key, max);
      const start = e.key.length > w.length ? editDistance(w, e.key.slice(0, w.length), max) : Infinity;
      // A whole-word match ranks above a matching start at the same distance.
      if (whole <= max || start <= max) fixes.push({ entry: e, d: Math.min(whole, start + 0.5) });
    }
    fixes.sort((a, b) => a.d - b.d || b.entry.weight - a.entry.weight || a.entry.key.length - b.entry.key.length);
  }
  // A word that is still being typed gets completions first; a known word gets nothing but
  // completions; a word nothing starts with is probably misspelt, so it gets corrections.
  const completions = complete.map(c => ({ text: c.entry.text, kind: 'complete' as const }));
  const corrections = known ? [] : fixes.map(f => ({ text: f.entry.text, kind: 'fix' as const }));
  const ordered: Suggestion[] = [...completions, ...corrections];
  const seen = new Set<string>();
  return ordered.filter(s => !seen.has(s.text.toLowerCase()) && seen.add(s.text.toLowerCase())).slice(0, limit);
}

/** Puts the chosen suggestion in place of the word under the caret and says where the caret goes next. */
export function applySuggestion(text: string, at: { start: number; end: number }, choice: string): { text: string; caret: number } {
  const after = text.slice(at.end);
  const glue = after.startsWith(' ') ? '' : ' ';
  const next = text.slice(0, at.start) + choice + glue + after;
  return { text: next, caret: at.start + choice.length + 1 };
}
