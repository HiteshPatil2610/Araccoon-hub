import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';

/** Arrow-key tabs. The chosen tab stays in view when the row scrolls sideways. */
export function TabList<T extends string>({ label, items, value, onChange, controls, className, tabClass, style, children }: {
  label: string; items: readonly T[]; value: T; onChange: (value: T) => void; controls: string;
  className?: string; tabClass?: string; style?: CSSProperties; children: (item: T, selected: boolean) => ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return; }
    const row = list.current, tab = row?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!row || !tab || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: tab.offsetLeft - row.offsetLeft - 40, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, [value]);
  const onKeyDown = (e: KeyboardEvent) => {
    const now = items.indexOf(value);
    const next = { ArrowRight: now + 1, ArrowLeft: now - 1, Home: 0, End: items.length - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = (next + items.length) % items.length;
    onChange(items[i]!);
    list.current?.querySelectorAll<HTMLElement>('[role=tab]')[i]?.focus({ preventScroll: true });
  };
  return (
    <div ref={list} role="tablist" aria-label={label} className={className} style={style} onKeyDown={onKeyDown}>
      {items.map(item => (
        <button key={item} type="button" role="tab" aria-selected={item === value} aria-controls={controls} tabIndex={item === value ? 0 : -1}
          className={tabClass} onClick={() => onChange(item)}>{children(item, item === value)}</button>
      ))}
    </div>
  );
}

/**
 * Content that slides in from the side you are heading to when `id` changes. The first render is still.
 * `order` gives each id a position, so going back slides the other way.
 */
export function Swap({ id, order = 0, className = '', children, ...rest }: { id: string; order?: number; className?: string; children: ReactNode } & Record<`aria-${string}`, string> & { role?: string; panelId?: string }) {
  const { panelId, ...attributes } = rest;
  const last = useRef({ id, order, direction: 0 });
  if (last.current.id !== id) last.current = { id, order, direction: order < last.current.order ? -1 : 1 };
  const { direction } = last.current;
  return (
    <div id={panelId} {...attributes}>
      <div key={id} className={`${direction ? 'swap' : ''} ${className}`} style={{ '--dx': `${18 * direction}px` } as CSSProperties}>{children}</div>
    </div>
  );
}
