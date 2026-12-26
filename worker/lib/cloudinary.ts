import { sha256Hex } from './crypto';

// Sign and send uploads inside the Worker. Never return the provider response to a browser.

export const IMAGE_FOLDER = 'araccoon-hub/products';

export interface ImageStore {
  readonly configured: boolean;
  upload(file: Blob): Promise<string | null>;
  isOwnImage(url: string, publicId: string | null): boolean;
  deliveryUrl(publicId: string, width?: number): string;
  destroy(publicId: string): Promise<boolean>;
}

type CloudinaryConfig = { cloudName: string; apiKey: string; apiSecret: string; uploadPreset: string };

async function signParams(params: Record<string, string | number>, apiSecret: string): Promise<string> {
  const toSign = Object.keys(params).sort().map(k => `${k}=${params[k]}`).join('&');
  return sha256Hex(`${toSign}${apiSecret}`);
}

export function cloudinaryStore(cfg: CloudinaryConfig | null, fetcher: typeof fetch = fetch): ImageStore {
  return {
    configured: cfg !== null,
    async upload(file) {
      if (!cfg) throw new Error('Image uploads are not configured (CLOUDINARY_* settings).');
      const timestamp = Math.floor(Date.now() / 1000);
      const params = { folder: IMAGE_FOLDER, timestamp, upload_preset: cfg.uploadPreset };
      const body = new FormData();
      body.set('file', file, 'photo');
      body.set('api_key', cfg.apiKey);
      body.set('signature', await signParams(params, cfg.apiSecret));
      for (const [name, value] of Object.entries(params)) body.set(name, String(value));
      const response = await fetcher(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/upload`, {
        method: 'POST', body, redirect: 'manual', signal: AbortSignal.timeout(45_000),
      });
      if (!response.ok) { await response.body?.cancel(); return null; }
      const data = await response.json() as { public_id?: unknown };
      return typeof data.public_id === 'string' && data.public_id.startsWith(IMAGE_FOLDER + '/')
        && /^[a-zA-Z0-9_-]+$/.test(data.public_id.slice(IMAGE_FOLDER.length + 1)) ? data.public_id : null;
    },
    isOwnImage(url, publicId) {
      if (!cfg || !publicId || !publicId.startsWith(`${IMAGE_FOLDER}/`)) return false;
      try {
        const u = new URL(url);
        return u.protocol === 'https:' && u.hostname === 'res.cloudinary.com'
          && u.pathname.startsWith(`/${cfg.cloudName}/image/upload/`) && u.pathname.includes(`/${publicId}`);
      } catch {
        return false;
      }
    },
    deliveryUrl(publicId, width = 1200) {
      // f_auto/q_auto: Cloudinary re-encodes to an optimal safe format; c_limit caps size.
      return `https://res.cloudinary.com/${cfg?.cloudName}/image/upload/f_auto,q_auto,c_limit,w_${width}/${publicId}`;
    },
    async destroy(publicId) {
      if (!cfg || !publicId.startsWith(`${IMAGE_FOLDER}/`)) return false;
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = await signParams({ public_id: publicId, timestamp }, cfg.apiSecret);
      const body = new FormData();
      body.set('public_id', publicId);
      body.set('timestamp', String(timestamp));
      body.set('api_key', cfg.apiKey);
      body.set('signature', signature);
      const res = await fetcher(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/destroy`, { method: 'POST', redirect: 'manual', body, signal: AbortSignal.timeout(5000) });
      return res.ok;
    },
  };
}
