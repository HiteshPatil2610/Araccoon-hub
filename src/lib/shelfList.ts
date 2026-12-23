import type { PublicProduct } from '../../shared/types';
import { SHELF_KEYS, SHELVES, shelfOf, type Aisle, type Shelf } from '../../shared/shelves';

export interface ShelfFinds { key: Shelf; finds: PublicProduct[] }

/** Shelves that have finds, in the site's order. */
export function shelfList(products: readonly PublicProduct[]): ShelfFinds[] {
  return SHELF_KEYS.map(key => ({ key, finds: products.filter(p => shelfOf(p) === key) })).filter(s => s.finds.length);
}

export const inAisle = (list: readonly ShelfFinds[], aisle: Aisle) => list.filter(s => SHELVES[s.key].aisle === aisle);

/** The kinds on a shelf, in the order the owner's finds first show them. */
export const typesOn = (finds: readonly PublicProduct[]) => [...new Set(finds.flatMap(f => f.productType ?? []))];

/** A few finds that show the width of a shelf: one of each kind first, then the rest. */
export function sampler(finds: readonly PublicProduct[], limit: number): PublicProduct[] {
  const first = typesOn(finds).map(t => finds.find(f => f.productType === t)!);
  return [...first, ...finds.filter(f => !first.includes(f))].slice(0, limit);
}
