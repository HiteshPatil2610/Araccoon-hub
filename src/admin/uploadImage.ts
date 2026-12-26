import { api, HttpError } from '../lib/api';

import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '../../shared/upload';
export { IMAGE_TYPES };

/** Why a chosen file cannot be used, or null when it can. The upload service enforces the same limits. */
export function imageProblem(file: File): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return 'Use a JPG, PNG, WEBP or GIF image.';
  return file.size > MAX_IMAGE_BYTES ? 'Images must be 8 MB or smaller.' : null;
}

/** What to tell the owner when an upload fails. */
export const uploadMessage = (e: unknown) => (e instanceof HttpError && e.status === 503 ? 'Image uploads are not configured yet — paste an image URL instead.' : e instanceof Error ? e.message : 'Upload failed.');

export const uploadImage = api.uploadImage;
