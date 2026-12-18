import { useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, CheckCircle2, Dices, ExternalLink, Share2, X } from 'lucide-react';
import { Dialog } from './Dialog';
import { ProductImage } from './ProductImage';
import { storeLabel } from './ProductCard';
import { ProductDescription } from './ProductDescription';
import { SectionLabel } from './cine';
import type { OutboundSource, useOutbound } from '../lib/outbound';
import type { PublicProduct } from '../../shared/types';
import { findPath } from '../../shared/finds';
import { TIER_LABELS } from '../../shared/productFacts';
import { useToast } from './Toasts';
import { QuickViewSave } from './ListPicker';
import { shareLink } from '../lib/share';
import { relatedFinds } from '../lib/catalog';

/** Quick-view dialog and the "Opening Amazon" notice, shared by every page that lists products. */
export function ProductOverlays({ quick, onCloseQuick, outbound, from, surprise = false, onSurprise, browse, pool, onShow }: {
  quick: PublicProduct | null; onCloseQuick: () => void; outbound: ReturnType<typeof useOutbound>; from?: OutboundSource;
  /** The find was chosen by "Surprise me"; `onSurprise` swaps in another one. */
  surprise?: boolean; onSurprise?: () => void;
  /** Finds related to the current one; "More like this" draws from this catalog (defaults to `browse`). */
  browse?: readonly PublicProduct[]; pool?: readonly PublicProduct[];
  /** Opens a related find in the current Quick View. */
  onShow?: (find: PublicProduct) => void;
}) {
  const toast = useToast();
  const root = useRef<HTMLDivElement>(null);
  const more = quick && onShow ? relatedFinds(pool ?? browse ?? [], quick) : null;
  // A "More like this" tile disappears when its find opens, so focus moves to the dialog instead of being lost.
  const jumped = useRef(false);
  const show = (find: PublicProduct, jump = false) => { jumped.current = jump; onShow?.(find); };
  const quickId = quick?.id;
  useLayoutEffect(() => {
    if (!quickId) return;
    root.current?.parentElement?.scrollTo({ top: 0 });
    if (jumped.current) root.current?.closest<HTMLElement>('[role=dialog]')?.focus();
    jumped.current = false;
  }, [quickId]);
  const share = (find: PublicProduct) => shareLink(`${window.location.origin}${findPath(find)}`, find.title, toast, 'Link copied. Paste it anywhere to share this find.');
  return (
    <>
      <Dialog open={quick !== null} onClose={onCloseQuick} title="Quick view" wide animated>
        {quick && (
          <div ref={root}>
            <ProductTitle key={quick.id} title={quick.title} />
            <div className="quick-view">
              {surprise && (
                <p className="surprise-note quick-view__surprise" role="status">
                  <img src="/art/video-concept/raccoon-picks-box-720.webp" alt="" width={604} height={720} decoding="async" draggable={false} />
                  <span className="eyebrow text-red">The raccoon dug this one out for you</span>
                </p>
              )}
              {/* Image and actions stay in view while long descriptions scroll beside them. */}
              <div className="quick-view__aside">
                <div className="cd-still aspect-square quick-view__frame">
                  <ProductImage key={quick.id} src={quick.imageUrl} title={quick.title} className="w-full h-full object-contain p-[8%]" />
                </div>
                <div>
                  <button type="button" disabled={outbound.state?.status === 'opening'} className="btn btn-primary btn-bar" onClick={() => { void outbound.open(quick, from); onCloseQuick(); }}>
                    View on {storeLabel(quick.store)} <ArrowUpRight className="w-4 h-4" />
                  </button>
                  <p className="mt-2 text-xs text-muted-fg">Opens Amazon in a new tab. Prices are set by Amazon.</p>
                </div>
                <div className="quick-view__actions">
                  <QuickViewSave key={quick.id} product={quick} />
                  <button type="button" className="btn" onClick={() => void share(quick)}><Share2 className="w-4 h-4" aria-hidden="true" /> Share this find</button>
                  {surprise && onSurprise && <button type="button" className="btn" onClick={onSurprise}><Dices className="w-4 h-4" aria-hidden="true" /> Another one</button>}
                </div>
              </div>
              <div className="quick-view__body">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <SectionLabel className="text-muted-fg">{quick.category}</SectionLabel>
                  {quick.badge && <span className="chip !bg-red !border-red !text-white">{quick.badge}</span>}
                  {quick.tier && <span className="chip">{TIER_LABELS[quick.tier]}</span>}
                </div>
                {(quick.brand || quick.productType) && (
                  <p className="mt-3 text-sm text-muted-fg">{[quick.brand, quick.productType].filter(Boolean).join(' · ')}</p>
                )}
                {quick.pickNote && (
                  <figure className="pick-note">
                    <figcaption className="eyebrow text-red">Why we picked it</figcaption>
                    <blockquote className="mt-2">{quick.pickNote}</blockquote>
                  </figure>
                )}
                <ProductDescription text={quick.description} className="mt-4" />
              </div>
            </div>
            {/* Outside the two columns, so the sticky image and actions never ride over it. */}
            {more && more.finds.length > 0 && (
              <section className="quick-view__more" aria-labelledby="quick-view-more">
                <h3 id="quick-view-more" className="eyebrow text-muted-fg">{more.similar ? 'More like this' : 'More finds'}</h3>
                <ul className="quick-view__more-list">
                  {more.finds.map(p => (
                    <li key={p.id}>
                      <button type="button" className="quick-view__tile" onClick={() => show(p, true)}>
                        <span className="cd-still quick-view__tile-image"><ProductImage src={p.imageUrl} title={p.title} compact className="w-full h-full object-contain p-[10%]" /></span>
                        <span className="quick-view__tile-title">{p.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </Dialog>

      <AnimatePresence>
        {outbound.state && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            role="status" className="fixed bottom-6 left-4 right-4 sm:left-auto sm:w-96 z-50 rounded-[var(--radius-l)] bg-ink-700 text-white shadow-[var(--shadow-card)] px-4 pb-4 pt-6">
            {/* BookingCard notch medallion */}
            <span className="absolute -top-[18px] left-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-red border-[3px] border-ink-700 flex items-center justify-center" aria-hidden="true"><CheckCircle2 className="w-4 h-4" /></span>
            <div className="flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <p className="eyebrow text-[var(--cd-gray-300)]">
                  {outbound.state.status === 'opening' ? 'Opening Amazon…' : outbound.state.status === 'opened' ? 'Opened in a new tab' : 'Your browser blocked the new tab'}
                </p>
                <p className="font-display text-2xl leading-none mt-2 truncate">{outbound.state.product.title}</p>
                {outbound.state.status === 'blocked' && outbound.state.url && (
                  <a href={outbound.state.url} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-bar mt-3">
                    Open on Amazon <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
              <button type="button" disabled={outbound.state.status === 'opening'} onClick={outbound.dismiss} aria-label="Dismiss" className="icon-btn !border-white/40"><X className="w-4 h-4" /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Long names expand inside the scroller, leaving the close control in reach. */
function ProductTitle({ title }: { title: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    const el = heading.current;
    if (!el || expanded) return;
    const measure = () => setOverflows(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [expanded, title]);
  return (
    <div className="mb-3">
      <h3 ref={heading} className={`text-2xl sm:text-3xl !leading-tight [overflow-wrap:anywhere] ${expanded ? '' : 'line-clamp-2'}`}>{title}</h3>
      {overflows && <button type="button" className="min-h-11 text-sm font-bold underline underline-offset-4"
        aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
        {expanded ? 'Show less' : 'Show full title'}
      </button>}
    </div>
  );
}
