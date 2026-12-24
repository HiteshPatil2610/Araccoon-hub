import { ArrowDown, ArrowUp, Eye, EyeOff } from 'lucide-react';
import { HOME_SECTIONS, formatHomeLayout, parseHomeLayout } from '../../shared/homeLayout';

/** The home page's sections in order, each with a show or hide switch. */
export function HomeOrder({ value, onChange, disabled }: { value: string; onChange: (value: string) => void; disabled: boolean }) {
  const places = parseHomeLayout(value);
  const move = (i: number, by: -1 | 1) => { const next = [...places]; next.splice(i + by, 0, ...next.splice(i, 1)); onChange(formatHomeLayout(next)); };
  return (
    <div>
      <p className="field-label">What the home page shows, in order</p>
      <p className="text-xs text-muted-fg mb-2">The big Raccoon Hub opening always comes first. A section with nothing in it stays hidden by itself.</p>
      <ol className="panel-sm overflow-hidden">
        {places.map(({ key, on }, i) => {
          const { name, about } = HOME_SECTIONS[key];
          return (
            <li key={key} className="flex items-center gap-3 px-3 py-2 border-b border-line last:border-0">
              <div className={`min-w-0 flex-1 ${on ? '' : 'opacity-60'}`}><p className="font-semibold">{name}{!on && <span className="chip ml-2">Hidden</span>}</p><p className="text-xs text-muted-fg">{about}</p></div>
              <button type="button" className="btn btn-ghost !px-2" disabled={disabled || i === 0} aria-label={`Move ${name} up`} onClick={() => move(i, -1)}><ArrowUp className="w-4 h-4" /></button>
              <button type="button" className="btn btn-ghost !px-2" disabled={disabled || i === places.length - 1} aria-label={`Move ${name} down`} onClick={() => move(i, 1)}><ArrowDown className="w-4 h-4" /></button>
              <button type="button" className="btn btn-ghost !px-2" disabled={disabled || key === 'finds'} aria-label={`${on ? 'Hide' : 'Show'} ${name}`} onClick={() => onChange(formatHomeLayout(places.map((p, j) => (j === i ? { ...p, on: !on } : p))))}>{on ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}</button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
