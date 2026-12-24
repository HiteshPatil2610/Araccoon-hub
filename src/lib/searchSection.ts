import type { PublicProduct } from '../../shared/types';
import { specKey } from '../../shared/productFacts';
import { SHELVES, shelfOf, typePlural } from '../../shared/shelves';
import type { ParsedQuery } from './querySearch';

/**
 * A search that only names a kind of thing ("mouse" or "mice", but not "mouse under 2k") opens its own page instead of a
 * list of matches: the shelf when it is named after that kind, else the shelf narrowed to it. Null for any other search.
 */
export function sectionFor(query: ParsedQuery, products: readonly PublicProduct[]): string | null {
  if (query.types.length !== 1 || query.words.length || query.brands.length || query.knownBrand || query.tier || query.priceMin !== null || query.priceMax !== null) return null;
  const find = products.find(p => p.productType && specKey(p.productType) === query.types[0]);
  if (!find) return null;
  const shelf = shelfOf(find);
  return `/browse?shelf=${shelf}${typePlural(find.productType!) === SHELVES[shelf].name ? '' : `&type=${encodeURIComponent(find.productType!)}`}`;
}
