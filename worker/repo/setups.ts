import type { Db } from '../db/db';
import type { PublicSetup, Setup, SetupItem, SetupStatus } from '../../shared/setups';
import type { SetupInput } from '../../shared/setupSchema';
import type { Room } from '../../shared/shelves';
import { findSlug } from '../../shared/finds';
import { UnknownProductError } from './collections';

interface Row {
  id: string; slug: string; title: string; line: string; story: string; room: Room; photo_url: string | null; photo_public_id: string | null;
  photo_alt: string; status: SetupStatus; sort_order: number; updated_at: Date; items: SetupItem[];
}

const toPublicSetup = (r: Row): PublicSetup => ({
  id: r.id, slug: r.slug, title: r.title, line: r.line, story: r.story, room: r.room, photoUrl: r.photo_url, photoAlt: r.photo_alt, items: r.items,
});
const toSetup = (r: Row): Setup => ({ ...toPublicSetup(r), photoPublicId: r.photo_public_id, status: r.status, sortOrder: r.sort_order, updatedAt: r.updated_at.toISOString() });

const ITEMS = `COALESCE(jsonb_agg(jsonb_build_object('productId', i.product_id, 'x', i.x, 'y', i.y, 'note', i.note) ORDER BY i.position) FILTER (WHERE i.product_id IS NOT NULL), '[]'::jsonb) AS items`;
const ORDER = 'ORDER BY s.sort_order ASC, s.created_at ASC, s.id ASC';
const isId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

/** Every setup with all its finds (owner hub). */
export async function listSetups(db: Db): Promise<Setup[]> {
  const { rows } = await db.query<Row>(`SELECT s.*, ${ITEMS} FROM setups s LEFT JOIN setup_items i ON i.setup_id = s.id GROUP BY s.id ${ORDER}`);
  return rows.map(toSetup);
}

export async function getSetup(db: Db, id: string): Promise<Setup | undefined> {
  if (!isId(id)) return undefined;
  const { rows } = await db.query<Row>(`SELECT s.*, ${ITEMS} FROM setups s LEFT JOIN setup_items i ON i.setup_id = s.id WHERE s.id = $1 GROUP BY s.id`, [id]);
  return rows[0] && toSetup(rows[0]);
}

/** Published setups that show at least one published find; hidden finds are left out. */
export async function listPublicSetups(db: Db): Promise<(PublicSetup & { updatedAt: string })[]> {
  const { rows } = await db.query<Row>(
    `SELECT s.*, ${ITEMS} FROM setups s JOIN setup_items i ON i.setup_id = s.id JOIN products p ON p.id = i.product_id AND p.status = 'published'
     WHERE s.status = 'published' GROUP BY s.id ${ORDER}`);
  return rows.map(r => ({ ...toPublicSetup(r), updatedAt: r.updated_at.toISOString() }));
}

async function setItems(tx: Db, id: string, items: SetupInput['items']): Promise<void> {
  await tx.query('DELETE FROM setup_items WHERE setup_id = $1', [id]);
  if (!items.length) return;
  const { rowCount } = await tx.query(
    `INSERT INTO setup_items (setup_id, product_id, position, x, y, note)
     SELECT $1, p.id, t.ord, t.x, t.y, t.note
     FROM unnest($2::uuid[], $3::real[], $4::real[], $5::text[]) WITH ORDINALITY AS t(id, x, y, note, ord) JOIN products p ON p.id = t.id`,
    [id, items.map(i => i.productId), items.map(i => i.x), items.map(i => i.y), items.map(i => i.note)]);
  if (rowCount !== items.length) throw new UnknownProductError();
}

/** A free address from the title. Fixed once created, so shared links keep working after a rename. */
async function freeSlug(tx: Db, title: string): Promise<string> {
  const base = findSlug(title) || 'setup';
  const { rows } = await tx.query<{ slug: string }>('SELECT slug FROM setups WHERE slug = $1 OR slug LIKE $2', [base, `${base}-%`]);
  const taken = new Set(rows.map(r => r.slug));
  if (!taken.has(base)) return base;
  for (let n = 2; ; n++) if (!taken.has(`${base}-${n}`)) return `${base}-${n}`;
}

const values = (s: SetupInput) => [s.title, s.line, s.story, s.room, s.photoUrl, s.photoPublicId, s.photoAlt, s.status];

export async function insertSetup(db: Db, input: SetupInput): Promise<Setup> {
  const id = await db.tx(async (tx) => {
    // Serialises address and order allocation between two saves at once.
    await tx.query('SELECT pg_advisory_xact_lock($1)', [4_204_201_339]);
    const slug = await freeSlug(tx, input.title);
    const { rows } = await tx.query<{ id: string }>(
      `INSERT INTO setups (title, line, story, room, photo_url, photo_public_id, photo_alt, status, slug, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, (SELECT COALESCE(max(sort_order), 0) + 1 FROM setups)) RETURNING id`, [...values(input), slug]);
    await setItems(tx, rows[0]!.id, input.items);
    return rows[0]!.id;
  });
  return (await getSetup(db, id))!;
}

export async function updateSetup(db: Db, id: string, input: SetupInput): Promise<Setup | undefined> {
  await db.tx(async (tx) => {
    const { rowCount } = await tx.query(
      `UPDATE setups SET title = $1, line = $2, story = $3, room = $4, photo_url = $5, photo_public_id = $6, photo_alt = $7, status = $8, updated_at = now() WHERE id = $9`,
      [...values(input), id]);
    if (rowCount) await setItems(tx, id, input.items);
  });
  return getSetup(db, id);
}

/** Puts the setups in the given order; ones the list leaves out follow in the order they had. */
export async function orderSetups(db: Db, ids: string[]): Promise<void> {
  await db.query(
    `UPDATE setups s SET sort_order = o.n FROM (
       SELECT s2.id, row_number() OVER (ORDER BY t.ord NULLS LAST, s2.sort_order, s2.created_at) AS n
       FROM setups s2 LEFT JOIN unnest($1::uuid[]) WITH ORDINALITY AS t(id, ord) ON t.id = s2.id) o WHERE o.id = s.id`, [ids]);
}

export async function deleteSetup(db: Db, id: string): Promise<boolean> {
  return (await db.query('DELETE FROM setups WHERE id = $1', [id])).rowCount > 0;
}
