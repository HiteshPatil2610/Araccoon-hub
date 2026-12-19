import { memo } from 'react';
import { ProductImage } from './ProductImage';
import { cardSummary, cardTitle, shelves } from '../lib/discovery';
import { ArrowRight, Bookmark } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { ListPicker, useSaveToList } from './ListPicker';

export function storeLabel(store: string) {
  return store === 'amazon.in' ? 'Amazon.in' : store === 'amazon.com' ? 'Amazon' : store;
}

/**
 * Catalog card. The whole card opens Quick View (the Amazon link lives there, so visitors see the find first):
 * the "Quick view" button's ::after covers the card, so a click anywhere lands on one real, focusable button.
 * The save button sits above that layer and opens "Save to a list" without opening Quick View.
 */
export const ProductCard = memo(function ProductCard({ product, onQuickView, daily }: {
  product: PublicProduct; daily?: boolean; onQuickView: (p: PublicProduct) => void;
}) {
  const save = useSaveToList(product);
  const pickerId = `save-${product.id}`;

  return (
    <article
      className={`group product-card relative flex flex-col min-w-0 ${save.open ? 'product-card--picking' : ''}`}
      data-morph
      aria-labelledby={`p-${product.id}`}
    >
      <div className="product-card__photo relative w-full">
        <ProductImage src={product.imageUrl} title={product.title} lazy className="w-full h-full object-contain" />
        {(daily || product.badge) && <span className="product-card__badge">{daily ? '✦ Today’s pick' : product.badge}</span>}
      </div>
      <button ref={save.trigger} type="button" onClick={e => { e.stopPropagation(); save.press(); }} aria-expanded={save.open} aria-controls={save.open ? pickerId : undefined}
        title="Lists are kept in this browser only"
        className={`stash-btn product-card__save absolute top-3 right-3 ${save.saved ? 'stash-btn--on' : ''}`}
        aria-label={save.saved ? `Saved in ${save.inLists.length === 1 ? `“${save.inLists[0]!.name}”` : `${save.inLists.length} lists`}. Change lists: ${product.title}` : `Save to a list: ${product.title}`}>
        <Bookmark className="w-4 h-4" aria-hidden="true" fill={save.saved ? 'currentColor' : 'none'} />
      </button>
      {save.open && (
        <div id={pickerId} className="product-card__picker">
          <ListPicker product={product} onClose={save.close} trigger={save.trigger} status={save.status} className="paper" />
        </div>
      )}
      <span className="product-card__category">{shelves(product)[0]}</span>
      <h3 id={`p-${product.id}`} className="product-card__title line-clamp-2">
        {cardTitle(product.title)}
      </h3>
      <p className="product-card__spec text-sm mt-1 leading-normal text-muted-fg line-clamp-2">{cardSummary(product)}</p>
      <div className="product-card__foot mt-auto">
        <button type="button" onClick={() => onQuickView(product)} className="product-card__open" aria-label={`Quick view: ${product.title}`}>
          View details
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
});
