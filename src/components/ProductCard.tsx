import { memo, useId } from 'react';
import { Link } from 'react-router';
import { Bookmark } from 'lucide-react';
import { ProductImage } from './ProductImage';
import { cardSummary, cardTitle } from '../lib/discovery';
import type { PublicProduct } from '../../shared/types';
import type { OutboundSource } from '../lib/outbound';
import { TIER_LABELS } from '../../shared/productFacts';
import { factsOf, shelfOf } from '../../shared/shelves';
import { shelfText } from '../../shared/siteText';
import { useSiteText } from '../lib/siteText';
import { findPath } from '../../shared/finds';
import { ListPicker, useSaveToList } from './ListPicker';

export function storeLabel(store: string) {
  return store === 'amazon.in' ? 'Amazon.in' : store === 'amazon.com' ? 'Amazon' : store;
}

/** The bookmark disc: saves to the list used last, or opens the list picker for a saved find. */
export function SaveDisc({ product }: { product: PublicProduct }) {
  const save = useSaveToList(product);
  const pickerId = useId();
  return (
    <span className={`save-disc ${save.open ? 'is-picking' : ''}`}>
      <button ref={save.trigger} type="button" onClick={save.press} aria-expanded={save.open} aria-controls={save.open ? pickerId : undefined}
        title="Lists are kept in this browser only"
        className={`stash-btn product-card__save ${save.saved ? 'stash-btn--on' : ''}`}
        aria-label={save.saved ? `Saved in ${save.inLists.length === 1 ? `“${save.inLists[0]!.name}”` : `${save.inLists.length} lists`}. Change lists: ${product.title}` : `Save to a list: ${product.title}`}>
        <Bookmark className="w-4 h-4" aria-hidden="true" fill={save.saved ? 'currentColor' : 'none'} />
      </button>
      {save.open && (
        <span id={pickerId} className="product-card__picker">
          <ListPicker product={product} onClose={save.close} trigger={save.trigger} status={save.status} className="paper" />
        </span>
      )}
    </span>
  );
}

/**
 * Catalog card. The title link's ::after covers the card, so a click anywhere opens the find's own page and
 * there is one real link per card. The save disc sits above that layer. With a mouse or keyboard, three facts
 * rise over the photo.
 */
export const ProductCard = memo(function ProductCard({ product, daily, from }: {
  product: PublicProduct; daily?: boolean;
  /** Where outbound clicks should say they came from. */
  from?: OutboundSource;
}) {
  const text = useSiteText();
  const facts = factsOf(product).filter(f => f.value.length <= 40).slice(0, 3);
  return (
    <article className="group product-card relative flex flex-col min-w-0" data-morph aria-labelledby={`p-${product.id}`}>
      <div className="product-card__photo relative w-full">
        <ProductImage src={product.imageUrl} fit={product.imageFit} title={product.title} lazy className="w-full h-full object-contain" />
        {(daily || product.badge) && <span className="product-card__badge">{daily ? '✦ Today’s pick' : product.badge}</span>}
        {facts.length > 1 && (
          <dl className="product-card__facts" aria-hidden="true">
            {facts.map(f => <div key={f.name}><dt>{f.name}</dt><dd>{f.value}</dd></div>)}
          </dl>
        )}
      </div>
      <SaveDisc product={product} />
      <span className="product-card__category">
        {product.productType ?? shelfText(text, shelfOf(product)).name}{product.tier && <span className="product-card__tier">{TIER_LABELS[product.tier]}</span>}
      </span>
      <h3 className="product-card__title line-clamp-2">
        <Link id={`p-${product.id}`} to={findPath(product)} state={{ from }} className="product-card__link">{cardTitle(product.title)}</Link>
      </h3>
      <p className="product-card__spec text-sm mt-1 leading-normal text-muted-fg line-clamp-2">{cardSummary(product)}</p>
    </article>
  );
});
