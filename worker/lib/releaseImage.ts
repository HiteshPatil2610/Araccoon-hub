import type { Ctx } from '../app';
import { countImageRefs } from '../repo/products';

/** Deletes an uploaded image once no product or setup uses it. A failure only leaves an unused file behind. */
export async function releaseImage(c: Ctx, publicId: string | null) {
  if (!publicId) return;
  if ((await countImageRefs(c.get('db'), publicId)) > 0) return;
  try {
    await c.get('deps').images.destroy(publicId);
  } catch (err) {
    console.error(`[${c.get('correlationId')}] image cleanup failed: ${err instanceof Error ? err.message : err}`);
  }
}
