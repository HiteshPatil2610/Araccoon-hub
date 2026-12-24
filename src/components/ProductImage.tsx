import { useEffect, useState } from 'react';
import { smallerCopies } from '../lib/imageSizes';
import { ImageOff } from 'lucide-react';
import type { ImageFit } from '../../shared/types';

/** Shared stable fallback; never replaces a catalog image with unrelated photography. */
export function ProductImage({ src, title, className = '', compact = false, lazy = false, fit, sizes }: { src: string; /** How wide it is shown, so the right copy is downloaded. */ sizes?: string; fit?: ImageFit; title: string; className?: string; compact?: boolean; lazy?: boolean }) {
  const [failed, setFailed] = useState(false);
  const [plain, setPlain] = useState(false); // a smaller copy was missing: try the original before giving up
  useEffect(() => { setFailed(false); setPlain(false); }, [src]);
  const srcSet = plain ? undefined : smallerCopies(src);
  return failed || !src ? <div className={`flex items-center justify-center p-2 bg-muted text-muted-fg text-center break-words ${className}`} role="img" aria-label={`Image unavailable: ${title}`}>{compact ? <ImageOff className="w-6 h-6 shrink-0" aria-hidden="true" /> : 'Image unavailable'}</div> : <img loading={lazy ? 'lazy' : 'eager'} decoding="async" srcSet={srcSet} sizes={srcSet && (sizes ?? (compact ? '96px' : '(max-width: 767px) 60vw, (max-width: 1800px) 33vw, 480px'))} src={src} alt="" referrerPolicy="no-referrer" className={fit === 'cover' ? `${className} fills-frame` : className} onError={() => (srcSet ? setPlain(true) : setFailed(true))} />;
}
