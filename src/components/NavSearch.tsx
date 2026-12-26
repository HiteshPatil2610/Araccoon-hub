import { useEffect, useId, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, Search, X } from 'lucide-react';
import { findPath } from '../../shared/finds';
import { cardSummary, cardTitle } from '../lib/discovery';
import { useSettled } from '../lib/useSettled';
import { matchFinds, parseQuery } from '../lib/querySearch';
import { sectionFor } from '../lib/searchSection';
import { useCatalog } from '../lib/useCatalog';
import { useFindSearch } from '../lib/useFindSearch';
import { ProductImage } from './ProductImage';

/**
 * The nav bar's search. While you type it lists the first finds that match; Enter shows them all, or opens the shelf
 * when the words only name a kind of thing. On phones it covers the bar while it is open.
 */
export function NavSearch({ open, onClose }: { open: boolean; /** Phones only: puts the bar back. */ onClose: () => void }) {
  const id = useId();
  const navigate = useNavigate();
  const root = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const [active, setActive] = useState(false);
  const { products } = useCatalog({ enabled: active || open });
  const term = useSettled(value, 180);
  const { rows, vocab, query } = useFindSearch(active || open ? products : null, term);
  const words = value.trim();
  const found = term === value && words && products ? matchFinds(rows, query, vocab).rows.map(r => r.product) : [];
  const listed = active && term === value && Boolean(words) && Boolean(products);

  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  const finish = () => { setValue(''); setActive(false); input.current?.blur(); onClose(); };
  const go = () => {
    if (!words) { input.current?.focus(); return; }
    navigate(sectionFor(parseQuery(value, vocab), products ?? []) ?? `/browse?q=${encodeURIComponent(words)}`);
    finish();
  };

  return (
    <form ref={root} role="search" className={`nav-search ${open ? 'is-open' : ''}`} onSubmit={e => { e.preventDefault(); go(); }}
      onFocus={() => setActive(true)} onBlur={e => { if (!root.current?.contains(e.relatedTarget)) { setActive(false); if (!value) onClose(); } }}
      onKeyDown={e => { if (e.key === 'Escape') { e.preventDefault(); finish(); } }}>
      <input ref={input} type="search" aria-label="Search all finds" placeholder="Search finds" autoComplete="off" enterKeyHint="search" maxLength={100}
        aria-controls={listed ? `${id}-list` : undefined} value={value} onChange={e => setValue(e.target.value)} />
      <button type="button" className="nav-search__close" aria-label={value ? 'Clear and close search' : 'Close search'} hidden={!open && !value} onClick={finish}><X size={18} aria-hidden="true" /></button>
      <button type="submit" className="nav-search__go" aria-label="Show results"><Search size={16} strokeWidth={2.25} aria-hidden="true" /></button>
      {listed && (
        <div id={`${id}-list`} className="nav-search__panel">
          <p role="status" className="card-eyebrow">{found.length ? `${found.length} ${found.length === 1 ? 'find' : 'finds'}` : `Nothing for “${words}”`}</p>
          {found.length > 0 && <ul>
            {found.slice(0, 5).map(p => (
              <li key={p.id}>
                <span className="thumb"><ProductImage src={p.imageUrl} fit={p.imageFit} title={p.title} compact /></span>
                <span><Link to={findPath(p)} onClick={finish}>{cardTitle(p.title)}</Link><small>{cardSummary(p)}</small></span>
              </li>
            ))}
          </ul>}
          {found.length > 0
            ? <button type="submit" className="nav-search__all">See {found.length > 1 ? `all ${found.length}` : 'it'} on the page <ArrowRight size={16} aria-hidden="true" /></button>
            : <Link to="/finder" onClick={finish} className="nav-search__all">Help me choose instead <ArrowRight size={16} aria-hidden="true" /></Link>}
        </div>
      )}
    </form>
  );
}
