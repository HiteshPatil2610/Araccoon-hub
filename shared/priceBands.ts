import { specKey, type Tier } from './productFacts';

// A find's Amazon price is owner-only. Visitors get only the band it falls in, so search can
// answer "under 2k" without the site showing a rupee figure that may be out of date.

export const PRICE_BANDS = ['under-1k', '1k-2k', '2k-5k', '5k-10k', 'over-10k'] as const;
export type PriceBand = typeof PRICE_BANDS[number];

/** Highest price in each band, in whole rupees (inclusive); null = no upper limit. */
const BAND_MAX: Record<PriceBand, number | null> = {
  'under-1k': 1_000, '1k-2k': 2_000, '2k-5k': 5_000, '5k-10k': 10_000, 'over-10k': null,
};

export const PRICE_BAND_LABELS: Record<PriceBand, string> = {
  'under-1k': 'Under ₹1,000', '1k-2k': '₹1,000–2,000', '2k-5k': '₹2,000–5,000', '5k-10k': '₹5,000–10,000', 'over-10k': 'Over ₹10,000',
};

export const isPriceBand = (v: unknown): v is PriceBand => typeof v === 'string' && (PRICE_BANDS as readonly string[]).includes(v);

export const MAX_PRICE_INR = 10_000_000;

export function priceBandOf(priceInr: number | null | undefined): PriceBand | null {
  if (priceInr == null || !Number.isFinite(priceInr) || priceInr <= 0) return null;
  return PRICE_BANDS.find(b => { const max = BAND_MAX[b]; return max === null || priceInr <= max; }) ?? null;
}

function bandMin(band: PriceBand): number {
  const i = PRICE_BANDS.indexOf(band);
  return i === 0 ? 0 : BAND_MAX[PRICE_BANDS[i - 1]!]! + 1;
}

/**
 * Whether every price in the band is inside the limits. A band that only partly fits does not
 * match: "under ₹1,500" must not promise a ₹1,800 find just because it shares the ₹1,000–2,000 band.
 */
export function bandWithin(band: PriceBand, min: number | null, max: number | null): boolean {
  const top = BAND_MAX[band];
  if (max !== null && (top === null || top > max)) return false;
  if (min !== null && bandMin(band) < min) return false;
  return true;
}

/** Days after which the owner hub asks for the price to be checked again. */
export const PRICE_STALE_DAYS = 30;

export function priceIsStale(checkedAt: string | null, now = Date.now()): boolean {
  if (!checkedAt || !Number.isFinite(Date.parse(checkedAt))) return true;
  return now - Date.parse(checkedAt) > PRICE_STALE_DAYS * 86_400_000;
}

/**
 * Where budget ends and premium starts, per product type, in whole rupees:
 * [highest budget price, highest value-for-money price]. "Budget friendly" depends on the
 * kind of thing: ₹3,000 is premium for a mouse and cheap for a monitor. The owner tunes these.
 */
export const TIER_PRICE_RULES: Record<string, readonly [number, number]> = {
  Mouse: [1_000, 3_000],
  Keyboard: [1_500, 5_000],
  Headphones: [2_000, 8_000],
  Earbuds: [1_500, 5_000],
  Monitor: [10_000, 25_000],
  'Power bank': [1_000, 2_500],
  Charger: [800, 2_000],
  Speaker: [2_000, 6_000],
  'Desk lamp': [1_000, 3_000],
  Webcam: [2_000, 6_000],
};

/** A tier suggestion from the price, or null when the type has no rule or there is no price. */
export function suggestTier(productType: string, priceInr: number | null): Tier | null {
  if (priceInr == null || priceInr <= 0) return null;
  const key = specKey(productType);
  const rule = key ? Object.entries(TIER_PRICE_RULES).find(([t]) => specKey(t) === key)?.[1] : undefined;
  if (!rule) return null;
  return priceInr <= rule[0] ? 'budget' : priceInr <= rule[1] ? 'value' : 'premium';
}

/** "₹1,799.00", "1,799", "Rs. 1799" → 1799 (rounded to whole rupees); null when it is not a plausible price. */
export function parseInr(text: string): number | null {
  const m = text.replace(/\s+/g, '').match(/^(?:₹|rs\.?|inr)?(\d{1,3}(?:,\d{2,3})*|\d+)(?:\.(\d{1,2}))?$/i);
  if (!m) return null;
  const value = Math.round(Number(m[1]!.replace(/,/g, '') + (m[2] ? `.${m[2]}` : '')));
  return value > 0 && value <= MAX_PRICE_INR ? value : null;
}
