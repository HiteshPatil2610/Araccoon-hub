import { z } from 'zod';
import { productInputSchema } from '../../shared/schemas';
import type { Db } from '../db/db';
import { candidates, currentListing, saveListing } from '../repo/listingJobs';
import { unusedImages } from '../repo/products';
import type { ImageStore } from './cloudinary';
import { checkListing, LINK_CHECK_BATCH } from './linkCheck';

const version = z.string().max(40);
const schema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('listing'), id: z.uuid(), edited: version, checked: version.nullable() }),
  z.strictObject({ kind: z.literal('cleanup'), id: productInputSchema.shape.imagePublicId.removeDefault().unwrap() }),
]);
export type Job = z.output<typeof schema>;
export type Publish = (jobs: Job[]) => Promise<void>;

export async function enqueueListings(db: Db, publish: Publish) {
  const rows = await candidates(db, LINK_CHECK_BATCH);
  if (rows.length) await publish(rows.map(row => ({ kind: 'listing', ...row })));
  return rows.length;
}

export async function processJob(db: Db, images: ImageStore, transport: typeof fetch, body: unknown, retryTransient = true) {
  const job = schema.parse(body);
  if (job.kind === 'cleanup') {
    if ((await unusedImages(db, [job.id])).length && !await images.destroy(job.id)) {
      throw new Error('Image cleanup unavailable');
    }
    return;
  }
  const url = await currentListing(db, job);
  if (!url) return;
  const result = await checkListing(url, transport, retryTransient);
  await saveListing(db, job, url, result.status, result.priceInr);
}
