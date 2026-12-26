import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '../../shared/upload';
import { fail } from '../app';

function matches(type: string, bytes: Uint8Array) {
  const head = String.fromCharCode(...bytes);
  switch (type) {
    case 'image/jpeg': return head.startsWith('\xff\xd8\xff');
    case 'image/png': return head.startsWith('\x89PNG\r\n\x1a\n');
    case 'image/gif': return /^GIF8[79]a/.test(head);
    case 'image/webp': return head.startsWith('RIFF') && head.slice(8, 12) === 'WEBP';
    default: return false;
  }
}

export async function readPhoto(request: Request, deadline?: AbortSignal): Promise<Blob> {
  const type = request.headers.get('content-type')?.toLowerCase() ?? '';
  if (!IMAGE_TYPES.includes(type)) fail(415, 'Use a JPG, PNG, WEBP or GIF image.');
  if (Number(request.headers.get('content-length')) > MAX_IMAGE_BYTES) fail(413, 'Image exceeds 8 MB.');
  deadline?.throwIfAborted();
  const reader = request.body?.getReader();
  if (!reader) fail(400, 'Choose an image.');
  const cancel = () => { void reader.cancel().catch(() => {}); };
  deadline?.addEventListener('abort', cancel, { once: true });
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      deadline?.throwIfAborted();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > MAX_IMAGE_BYTES) {
        void reader.cancel().catch(() => {});
        fail(413, 'Image exceeds 8 MB.');
      }
      parts.push(Uint8Array.from(chunk.value));
    }
  } finally {
    deadline?.removeEventListener('abort', cancel);
    reader.releaseLock();
  }
  const file = new Blob(parts, { type });
  if (!matches(type, new Uint8Array(await file.slice(0, 12).arrayBuffer()))) fail(400, 'Invalid image format.');
  return file;
}
