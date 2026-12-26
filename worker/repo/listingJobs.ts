import type { Db } from '../db/db';
import type { ListingStatus } from '../../shared/types';

export interface ListingVersion { id: string; edited: string; checked: string | null }

export async function candidates(db: Db, limit: number) {
  return (await db.query<ListingVersion>(
    `SELECT id, extract(epoch FROM updated_at)::text AS edited, extract(epoch FROM link_checked_at)::text AS checked
       FROM products WHERE status = 'published'
       ORDER BY link_checked_at ASC NULLS FIRST, created_at, id LIMIT $1`, [limit])).rows;
}

export async function currentListing(db: Db, item: ListingVersion) {
  return (await db.query<{ affiliate_url: string }>(
    `SELECT affiliate_url FROM products WHERE id = $1 AND status = 'published'
       AND extract(epoch FROM updated_at)::text = $2
       AND extract(epoch FROM link_checked_at)::text IS NOT DISTINCT FROM $3`,
    [item.id, item.edited, item.checked])).rows[0]?.affiliate_url;
}

export async function saveListing(db: Db, item: ListingVersion, url: string, status: ListingStatus, price: number | null) {
  // A redelivery or an edit during the remote call must never overwrite a newer result.
  await db.query(
    `UPDATE products SET link_status = $5, link_checked_at = now(),
       price_inr = coalesce($6::integer, price_inr),
       price_checked_at = CASE WHEN $6::integer IS NULL THEN price_checked_at ELSE now() END
     WHERE id = $1 AND status = 'published' AND affiliate_url = $4
       AND extract(epoch FROM updated_at)::text = $2
       AND extract(epoch FROM link_checked_at)::text IS NOT DISTINCT FROM $3`,
    [item.id, item.edited, item.checked, url, status, price]);
}
