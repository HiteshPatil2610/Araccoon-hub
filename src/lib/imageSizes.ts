// Smaller copies of a photo, so a phone never downloads a 1500 px picture to show it at 160. Each service resizes
// from the address; one we do not know is used as it is.
const WIDTHS = [160, 320, 480, 640, 960, 1280, 1600, 2000];

const SERVICES: { host: RegExp; size: RegExp }[] = [
  { host: /^res\.cloudinary\.com$/, size: /(?<=\/image\/upload\/f_(?:auto|webp),q_auto,c_limit,w_)(\d+)(?=\/)/ },
  { host: /^images\.unsplash\.com$/, size: /(?<=[?&]w=)(\d+)/ },
  { host: /^(?:m\.media-amazon\.com|images-[a-z]+\.ssl-images-amazon\.com)$/, size: /(?<=\._(?:AC_)?SL)(\d+)(?=_\.)/ },
];

/** A srcset up to the size in the address, or undefined when the address cannot be resized. */
export function smallerCopies(url: string): string | undefined {
  let host: string;
  try { host = new URL(url).hostname; } catch { return undefined; }
  const service = SERVICES.find(s => s.host.test(host));
  if (host === 'images.unsplash.com' && new URL(url).searchParams.has('s')) return undefined;
  const full = Number(service?.size.exec(url)?.[1]);
  if (!service || !full) return undefined;
  // Only transform known delivery URLs. Keep the stored URL as the original fallback.
  const source = host === 'res.cloudinary.com'
    ? url.replace('/image/upload/f_auto,', '/image/upload/f_webp,')
    : host === 'images.unsplash.com' ? webpPhoto(url) : url;
  return [...WIDTHS.filter(w => w < full), full].map(w => `${source.replace(service.size, String(w))} ${w}w`).join(', ');
}

function webpPhoto(url: string) {
  const photo = new URL(url);
  photo.searchParams.set('fm', 'webp');
  if (photo.searchParams.get('auto') === 'format') photo.searchParams.delete('auto');
  return photo.href;
}
