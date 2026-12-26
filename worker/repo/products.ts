import type { Db } from '../db/db';
import type { ImageFit, ListingStatus, Product, PublicProduct, ProductStatus } from '../../shared/types';
import type { ProductInput } from '../../shared/schemas';
import type { ProductSpec } from '../../shared/productCopy';
import type { Tier } from '../../shared/productFacts';
import { normalizeAffiliateUrl } from '../../shared/urlPolicy';
import { priceBandOf } from '../../shared/priceBands';

interface Row {
  id: string; title: string; description: string; category: string; rating: string; review_count: number;
  image_url: string; image_public_id: string | null; affiliate_url: string; affiliate_tag: string | null;
  sub_id: string | null; badge: string | null; pick_note: string | null; featured: boolean; status: ProductStatus; sort_order: number;
  brand: string | null; product_type: string | null; tier: Tier | null; specs: ProductSpec[];
  image_fit: ImageFit; price_inr: number | null; price_checked_at: Date | null;
  created_at: Date; updated_at: Date; link_status: ListingStatus | null; link_checked_at: Date | null;
}

function storeOf(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '');
    return host === 'amzn.in' ? 'amazon.in' : host === 'amzn.to' ? 'amazon.com' : host;
  } catch {
    return 'amazon.com';
  }
}

export function toPublic(r: Row): PublicProduct {
  return {
    id: r.id, title: r.title, description: r.description, category: r.category,
    rating: Number(r.rating), reviewCount: r.review_count, imageUrl: r.image_url, imageFit: r.image_fit,
    badge: r.badge, pickNote: r.pick_note, brand: r.brand, productType: r.product_type, tier: r.tier, specs: r.specs,
    priceBand: priceBandOf(r.price_inr), featured: r.featured, store: storeOf(r.affiliate_url), createdAt: r.created_at.toISOString(),
  };
}

export function toProduct(r: Row, allowedHosts: readonly string[]): Product {
  return {
    ...toPublic(r),
    imagePublicId: r.image_public_id, affiliateUrl: r.affiliate_url, affiliateTag: r.affiliate_tag,
    subId: r.sub_id, status: r.status, sortOrder: r.sort_order, updatedAt: r.updated_at.toISOString(),
    priceInr: r.price_inr, priceCheckedAt: r.price_checked_at ? r.price_checked_at.toISOString() : null,
    linkHealthy: normalizeAffiliateUrl(r.affiliate_url, allowedHosts) !== null,
    listing: { status: r.link_status, checkedAt: r.link_checked_at ? r.link_checked_at.toISOString() : null },
  };
}

const ORDER = 'ORDER BY featured DESC, sort_order ASC, created_at DESC, id ASC';

function escapeLike(s: string) {
  return s.replace(/[\\%_]/g, ch => `\\${ch}`);
}

// A shared find can fall outside the first catalog page. Use the UUID index for its prefix.
export async function publishedFind(db: Db, prefix: string) {
  const { rows } = await db.query<Row>(
    `SELECT * FROM products WHERE status = 'published' AND id BETWEEN $1 AND $2 ${ORDER} LIMIT 1`,
    [prefix + '-0000-0000-0000-000000000000', prefix + '-ffff-ffff-ffff-ffffffffffff']);
  return rows[0] ? toPublic(rows[0]) : null;
}

export async function sitemapProducts(db: Db) {
  const { rows } = await db.query<Pick<Row, 'id' | 'title' | 'description' | 'category' | 'product_type' | 'updated_at'>>(
    `SELECT id, title, description, category, product_type, updated_at FROM products WHERE status = 'published' ${ORDER}`);
  return rows;
}

export async function listProducts(db: Db, f: { statuses: ProductStatus[]; category?: string; search?: string; featuredOnly?: boolean; limit: number; offset?: number; ids?: string[] }) {
  const where = ['status = ANY($1)'];
  const values: unknown[] = [f.statuses];
  if (f.category) {
    values.push(f.category);
    where.push(`lower(category) = lower($${values.length})`);
  }
  if (f.featuredOnly) where.push('featured');
  if (f.search) {
    values.push(`%${escapeLike(f.search)}%`);
    const p = `$${values.length}`;
    where.push(`(title ILIKE ${p} ESCAPE '\\' OR description ILIKE ${p} ESCAPE '\\' OR category ILIKE ${p} ESCAPE '\\' OR brand ILIKE ${p} ESCAPE '\\' OR product_type ILIKE ${p} ESCAPE '\\')`);
  }
  if (f.ids) {
    values.push(f.ids);
    where.push(`id = ANY($${values.length}::uuid[])`);
  }
  values.push(f.limit, f.offset ?? 0);
  const { rows } = await db.query<Row>(`SELECT * FROM products WHERE ${where.join(' AND ')} ${ORDER} LIMIT $${values.length - 1} OFFSET $${values.length}`, values);
  return rows;
}

export async function getProduct(db: Db, id: string): Promise<Row | undefined> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return undefined;
  const { rows } = await db.query<Row>('SELECT * FROM products WHERE id = $1', [id]);
  return rows[0];
}

const COLUMNS: Record<keyof ProductInput, string> = {
  title: 'title', description: 'description', category: 'category', rating: 'rating', reviewCount: 'review_count',
  imageUrl: 'image_url', imagePublicId: 'image_public_id', affiliateUrl: 'affiliate_url', affiliateTag: 'affiliate_tag',
  subId: 'sub_id', badge: 'badge', pickNote: 'pick_note', featured: 'featured', status: 'status', sortOrder: 'sort_order',
  brand: 'brand', productType: 'product_type', tier: 'tier', specs: 'specs', priceInr: 'price_inr', imageFit: 'image_fit',
};

// node-postgres would send a JS array as a Postgres array; the specs column is jsonb.
const param = (key: keyof ProductInput, value: unknown) => (key === 'specs' && value !== undefined ? JSON.stringify(value) : value);

export async function insertProduct(db: Db, input: ProductInput): Promise<Row> {
  const keys = Object.keys(COLUMNS) as (keyof ProductInput)[];
  const cols = keys.map(k => COLUMNS[k]);
  const price = `$${keys.indexOf('priceInr') + 1}::integer`;
  const { rows } = await db.query<Row>(
    `INSERT INTO products (${cols.join(', ')}, price_checked_at)
     VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')}, CASE WHEN ${price} IS NULL THEN NULL ELSE now() END) RETURNING *`,
    keys.map(k => param(k, input[k] ?? (k === 'specs' ? [] : k === 'imageFit' ? 'contain' : null)))
  );
  return rows[0]!;
}

// The owner API exposes millisecond timestamps. Advance the version even for
// two writes in the same millisecond, including bulk publish/archive.
export const nextProductVersion = "greatest(now(), updated_at + interval '1 millisecond')";

export async function updateProduct(db: Db, id: string, patch: Partial<ProductInput>, version: Date): Promise<Row | undefined> {
  const keys = (Object.keys(COLUMNS) as (keyof ProductInput)[]).filter(k => Object.hasOwn(patch, k) && patch[k] !== undefined);
  if (!keys.length) return getProduct(db, id);
  const sets = keys.map((k, i) => `${COLUMNS[k]} = $${i + 2}`);
  // Full form saves include the URL even when only the title changed.
  const url = keys.indexOf('affiliateUrl');
  if (url >= 0) {
    for (const col of ['link_status', 'link_checked_at']) {
      sets.push(`${col} = CASE WHEN affiliate_url = $${url + 2} THEN ${col} ELSE NULL END`);
    }
  }
  // Full form saves resend an unchanged price; only a new figure counts as a fresh check.
  const price = keys.indexOf('priceInr');
  if (price >= 0) {
    const p = `$${price + 2}::integer`;
    sets.push(`price_checked_at = CASE WHEN ${p} IS NULL THEN NULL WHEN price_inr IS DISTINCT FROM ${p} THEN now() ELSE price_checked_at END`);
  }
  const { rows } = await db.query<Row>(
    `UPDATE products SET ${sets.join(', ')}, updated_at = ${nextProductVersion}
     WHERE id = $1 AND date_trunc('milliseconds', updated_at) = $${keys.length + 2}::timestamptz RETURNING *`,
    [id, ...keys.map(k => param(k, patch[k])), version]
  );
  return rows[0];
}

export async function unusedImages(db: Db, ids: string[]): Promise<string[]> {
  const { rows } = await db.query<{ id: string }>(
    `SELECT DISTINCT id FROM unnest($1::text[]) AS images(id)
     WHERE NOT EXISTS (SELECT 1 FROM products WHERE image_public_id = images.id)
       AND NOT EXISTS (SELECT 1 FROM setups WHERE photo_public_id = images.id)`, [ids]);
  return rows.map(row => row.id);
}
