import type { Ctx } from '../app';

export async function releaseImage(c: Ctx, publicId: string | null) {
  await releaseImages(c, [publicId]);
}

export async function releaseImages(c: Ctx, ids: (string | null)[]) {
  const candidates = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (!candidates.length) return;
  try {
    const { publish } = c.get('deps');
    if (!publish) throw new Error('Missing queue');
    for (let i = 0; i < candidates.length; i += 100) {
      await publish(candidates.slice(i, i + 100).map(id => ({ kind: 'cleanup', id })));
    }
  } catch {
    // The edit already committed. Never encourage a duplicate edit on a queue failure.
    console.error({ event: 'image_cleanup_enqueue_failed', correlationId: c.get('correlationId') });
  }
}
