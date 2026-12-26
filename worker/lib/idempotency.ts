import { fail, type Ctx } from '../app';
import type { Db } from '../db/db';
import { claim, complete } from '../repo/receipts';
import { sha256Hex } from './crypto';
import { audit } from './audit';

export async function createOnce<T extends { id: string }>(
  c: Ctx, action: string, input: unknown, create: (db: Db) => Promise<T>,
  replay: (db: Db, id: string) => Promise<T | undefined>,
): Promise<T> {
  const db = c.get('db');
  const key = c.req.header('Idempotency-Key');
  // Older clients can still submit ordinary unkeyed writes.
  if (key === undefined) {
    const result = await create(db);
    await audit(c, action, 'success', result.id);
    return result;
  }
  if (!/^[a-zA-Z0-9_-]{16,128}$/.test(key)) fail(400, 'Invalid idempotency key.');
  const receipt = { owner: c.get('session')!.ownerId, action, key, fingerprint: await sha256Hex(JSON.stringify(input)) };
  const { result, repeated } = await db.tx(async tx => {
    const existing = await claim(tx, receipt);
    if (existing) {
      if (existing.fingerprint !== receipt.fingerprint) fail(409, 'This key was already used for a different request.');
      const row = await replay(tx, existing.result_id);
      if (!row) fail(410, 'The original record has been removed.');
      return { result: row, repeated: true };
    }
    const row = await create(tx);
    await complete(tx, receipt, row.id);
    return { result: row, repeated: false };
  });
  if (repeated) c.header('Idempotency-Replayed', 'true');
  else await audit(c, action, 'success', result.id);
  return result;
}
