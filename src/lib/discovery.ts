import type { PublicProduct } from '../../shared/types';
import { descriptionSummary, formatProductCopy } from '../../shared/productCopy';
import { specKey, specTemplate } from '../../shared/productFacts';
import { factsOf, typeOf, typePlural } from '../../shared/shelves';

export function displayProduct(product: PublicProduct): PublicProduct {
  // Read the type from the original listing title: the short name shown to visitors may no longer say what the thing is.
  return { ...product, ...formatProductCopy(product.title, product.description), productType: typeOf(product) };
}

// Keep persisted categories and existing links intact. Legacy imports defaulted to Tech.
type Find = Pick<PublicProduct, 'category' | 'title' | 'productType'> & { description?: string };
export function shelves(p: Find): string[] {
  const name = p.productType || p.title;
  switch (p.category) {
    case 'Tech & Gadgets':
      if (/\bwallpaper\b/i.test(name)) return ['Home'];
      if (/\bmouse (pad|mat)\b/i.test(name)) return ['Desk'];
      if (/\b(mouse|keyboard|monitor)\b/i.test(name) || /optical sensor|display: .*ips/i.test(p.description ?? '')) return ['Tech', 'Desk'];
      return ['Tech'];
    case 'Desk & Office': return ['Desk'];
    case 'Home & Living': return ['Home'];
    case 'Quirky Finds':
    case 'Fun & Novelty': return ['Fun'];
    default: return [p.category];
  }
}

export function indexCatalog(products: PublicProduct[]) {
  return products.map(product => {
    const groups = shelves(product);
    const { title, description, category, brand, productType } = product;
    const keywords = [title, description, category, brand, productType, productType ? typePlural(productType) : '', ...groups, ...product.specs.flatMap(s => [s.name, s.value])].join(' ').toLowerCase();
    return { product, groups, keywords };
  });
}

export function cardTitle(title: string) {
  const short = title.replace(/\b(peel and stick wallpaper)\b.*/i, 'Wallpaper').split(/\s+(?:[|–—]|- )|, /)[0] || title;
  if (short.length <= 45) return short;
  return short.slice(0, 46).replace(/\s+\S*$/, '') || title;
}

/** Compare like with like even when the owner entered details in a different order. */
export function cardSummary(product: Pick<PublicProduct, 'description' | 'specs' | 'productType'>) {
  const order = product.productType === 'Mouse' ? ['Connection', 'Weight', 'Max DPI'] : specTemplate(product.productType ?? '');
  const keys = order.map(specKey);
  const rank = (name: string) => {
    const index = keys.indexOf(specKey(name));
    return index === -1 ? keys.length : index;
  };
  const facts = factsOf(product).filter(s => s.value.length <= 24 && s.value.trim())
    .sort((a, b) => rank(a.name) - rank(b.name)).slice(0, 2);
  if (!facts.length) return descriptionSummary(product.description);
  return facts.map(s => /^\d+$/.test(s.value) ? s.name + ' ' + s.value : s.value).join(' · ');
}
