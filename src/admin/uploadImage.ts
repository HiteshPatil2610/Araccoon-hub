import { api, HttpError } from '../lib/api';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BYTES = 8 * 1024 * 1024;

/** Why a chosen file cannot be used, or null when it can. The upload service enforces the same limits. */
export function imageProblem(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a JPG, PNG, WEBP or GIF image.';
  return file.size > MAX_BYTES ? 'Images must be 8 MB or smaller.' : null;
}

/** What to tell the owner when an upload fails. */
export const uploadMessage = (e: unknown) => (e instanceof HttpError && e.status === 503 ? 'Image uploads are not configured yet — paste an image URL instead.' : e instanceof Error ? e.message : 'Upload failed.');

/** Sends a file straight to the image service with a short-lived signature from the API. */
export async function uploadImage(file: File, onProgress: (pct: number) => void): Promise<{ url: string; publicId: string }> {
  const sig = await api.signImageUpload();
  const form = new FormData();
  form.set('file', file);
  form.set('api_key', sig.apiKey);
  form.set('timestamp', String(sig.timestamp));
  form.set('signature', sig.signature);
  form.set('folder', sig.folder);
  form.set('upload_preset', sig.uploadPreset);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`);
    xhr.timeout = 60_000;
    xhr.ontimeout = () => reject(new Error('Upload timed out. Your details are still here; choose the image again to retry.'));
    xhr.upload.onprogress = e => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url && data.public_id) resolve({ url: data.secure_url, publicId: data.public_id });
        else reject(new Error(data.error?.message ?? 'The image upload was rejected.'));
      } catch {
        reject(new Error('Unexpected response from the image service.'));
      }
    };
    xhr.onerror = () => reject(new Error('Upload failed — check your connection and try again.'));
    xhr.send(form);
  });
}
