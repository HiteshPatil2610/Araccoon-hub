import type { Db } from '../db/db';

export interface Receipt {
  owner: string;
  action: string;
  key: string;
  fingerprint: string;
}

export async function claim(db: Db, receipt: Receipt) {
  const { owner, action, key, fingerprint } = receipt;
  const params = [owner, action, key];
  // A competing insert waits for the first transaction to commit or roll back.
  const insert = await db.query(
    `INSERT INTO write_receipts (owner_id, action, request_key, fingerprint) VALUES ($1,$2,$3,$4)
     ON CONFLICT DO NOTHING`, [...params, fingerprint]);
  if (insert.rowCount) return null;
  const { rows } = await db.query<{ fingerprint: string; result_id: string }>(
    'SELECT fingerprint, result_id FROM write_receipts WHERE owner_id=$1 AND action=$2 AND request_key=$3', params);
  if (!rows[0]?.result_id) throw new Error('Missing write receipt');
  return rows[0];
}

export async function complete(db: Db, receipt: Receipt, resultId: string) {
  await db.query('UPDATE write_receipts SET result_id=$4 WHERE owner_id=$1 AND action=$2 AND request_key=$3',
    [receipt.owner, receipt.action, receipt.key, resultId]);
}
