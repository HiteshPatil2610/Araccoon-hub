import type { Product } from '../../shared/types';
import { priceIsStale } from '../../shared/priceBands';

export const reviews = {
  details: 'Missing brand or type',
  price: 'Missing price',
  stale: 'Price needs review',
  broken: 'Blocked link',
  gone: 'Listing may be gone',
  unknown: 'Listing unconfirmed',
} as const;
export type Review = keyof typeof reviews;
export const reviewKeys = Object.keys(reviews) as Review[];

export function productReview(p: Product, now: number) {
  const issues: Review[] = [];
  if (!p.brand?.trim() || !p.productType?.trim()) issues.push('details');
  if (p.priceInr == null) issues.push('price');
  else if (priceIsStale(p.priceCheckedAt, now)) issues.push('stale');
  if (!p.linkHealthy) issues.push('broken');
  else if (p.listing.status === 'gone') issues.push('gone');
  else if (p.listing.status !== 'ok') issues.push('unknown');
  const text = [p.title, p.category, p.description, p.brand, p.productType, p.badge, p.tier,
    p.affiliateUrl, ...p.specs.flatMap(s => [s.name, s.value])].join(' ').toLowerCase();
  return { product: p, text, issues };
}

export function reviewProducts(rows: ReturnType<typeof productReview>[], status: string, search: string, review: string) {
  const terms = search.trim().toLowerCase().split(/\s+/);
  const counts = new Map<Review, number>();
  const visible: Product[] = [];
  for (const { product, text, issues } of rows) {
    if (status !== 'all' && product.status !== status) continue;
    if (!terms.every(term => text.includes(term))) continue;
    for (const issue of issues) counts.set(issue, (counts.get(issue) ?? 0) + 1);
    if (!review || issues.some(issue => issue === review)) visible.push(product);
  }
  return { counts, visible };
}
