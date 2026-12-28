import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import type { PublicProduct } from '../../shared/types';
import { findPath } from '../../shared/finds';
import { findsIn, setupPath, type PublicSetup } from '../../shared/setups';
import { roomText } from '../../shared/siteText';
import { cardSummary, cardTitle } from '../lib/discovery';
import { useSiteText } from '../lib/siteText';
import { ProductImage } from './ProductImage';
import { SaveDisc } from './ProductCard';
import { PointedPhoto, SetupPhoto, SetupTile } from './Setup';
import { Title } from './Title';

/** The owner's first setup, large, with its finds beside it, then the next three. */
export function HomeSetups({ setups, products }: { setups: readonly PublicSetup[]; products: readonly PublicProduct[] }) {
  const text = useSiteText();
  const [lead, ...rest] = setups;
  const [hot, setHot] = useState<string | null>(null);
  const [selected, select] = useState<string | null>(null);
  if (!lead) return null;
  const items = findsIn(lead, products);
  const marked = items.filter(i => i.x !== null && i.y !== null);
  const interactive = lead.photoUrl && marked.length > 0;
  const preview = interactive ? marked.slice(0, 3) : items.slice(0, 3);
  return (
    <section id="setups" className="home-section" aria-labelledby="setups-title">
      <div className="section-head">
        <h2 id="setups-title"><Title>{text.homeSetupsTitle}</Title></h2>
        <Link to="/setups" className="text-link">All setups <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <div className="lead-setup">
        {interactive ? (
          <div className="lead-setup__scene">
            <PointedPhoto key={lead.id} setup={lead} items={preview} hot={hot} onHot={setHot} onSelect={select} lazy />
          </div>
        ) : (
          <Link to={setupPath(lead.slug)} className="lead-setup__photo" tabIndex={-1} aria-hidden="true">
            <SetupPhoto setup={{ ...lead, photoAlt: '' }} finds={items.map(i => i.find)} />
          </Link>
        )}
        <div className="lead-setup__text">
          <p className="card-eyebrow">{roomText(text, lead.room).name}</p>
          <h3>{lead.title}</h3>
          {lead.line && <p>{lead.line}</p>}
          <ul>
            {preview.map(({ find, note }, index) => (
              <li key={find.id} className={(hot ?? selected) === find.id ? 'is-active' : undefined}
                onMouseEnter={() => setHot(find.id)} onMouseLeave={() => setHot(null)}
                onFocus={() => setHot(find.id)} onBlur={() => setHot(null)}>
                {interactive && <b aria-hidden="true">{index + 1}</b>}
                <span className="thumb"><ProductImage src={find.imageUrl} fit={find.imageFit} title={find.title} compact lazy /></span>
                <span><Link to={findPath(find)}>{cardTitle(find.title)}</Link><small>{note || cardSummary(find)}</small></span>
                <SaveDisc product={find} />
              </li>
            ))}
          </ul>
          <Link to={setupPath(lead.slug)} className="btn btn-sun">{items.length > preview.length ? `See all ${items.length} finds` : 'See the setup'}</Link>
        </div>
      </div>
      {rest.length > 0 && <div className="photo-row">{rest.slice(0, 3).map(s => <SetupTile key={s.id} setup={s} products={products} as="h3" />)}</div>}
    </section>
  );
}
