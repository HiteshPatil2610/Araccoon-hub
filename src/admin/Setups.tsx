import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { PageHeader } from './AdminLayout';
import { SetupEditor, blankSetup, fromSetup, type SetupForm } from './SetupEditor';
import { ConfirmDialog } from '../components/Dialog';
import { SetupPhoto } from '../components/Setup';
import { useToast } from '../components/Toasts';
import { SETUP_IDEAS, setupPath, type Setup, type SetupIdea } from '../../shared/setups';
import { ROOMS, typeOf } from '../../shared/shelves';
import type { Product } from '../../shared/types';

/** Owner page for setups: a photo, some words and the finds in it, published at /setups/<slug>. */
export function Setups() {
  const toast = useToast();
  const [setups, setSetups] = useState<Setup[] | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<{ setup: Setup | null; form: SetupForm } | null>(null);
  const [confirm, setConfirm] = useState<Setup | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const moving = useRef(false);
  const wanted = useRef<string[] | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      const [list, all] = await Promise.all([api.adminSetups(), api.adminProducts()]);
      setSetups(list);
      setProducts(all);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the setups.');
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const byId = useMemo(() => new Map(products.map(p => [p.id, p])), [products]);
  const live = (s: Setup) => s.items.filter(i => byId.get(i.productId)?.status === 'published').length;
  const open = (setup: Setup | null, form: SetupForm) => { setEditing({ setup, form }); window.scrollTo({ top: 0, behavior: 'instant' }); };

  /** An idea fills in the words and picks one published find of each kind it needs. */
  const start = (idea: SetupIdea) => open(null, {
    ...blankSetup, title: idea.title, line: idea.line, room: idea.room,
    items: idea.types.flatMap(type => { const p = products.find(x => x.status === 'published' && typeOf(x) === type); return p ? [{ productId: p.id, x: null, y: null, note: '' }] : []; }),
  });

  /** Moves at once and saves behind it. Clicks made while a save is on its way are kept and saved next. */
  const move = async (index: number, by: -1 | 1) => {
    if (!setups) return;
    const next = [...setups];
    next.splice(index + by, 0, ...next.splice(index, 1));
    setSetups(next);
    wanted.current = next.map(s => s.id);
    if (moving.current) return;
    moving.current = true;
    try {
      while (wanted.current) {
        const ids: string[] = wanted.current;
        wanted.current = null;
        await api.orderSetups(ids);
      }
    } catch (e) {
      wanted.current = null;
      toast('error', e instanceof Error ? e.message : 'Could not change the order.');
      void load(); // show the order that was really saved
    } finally {
      moving.current = false;
    }
  };

  const remove = async () => {
    if (!confirm || busy) return;
    setBusy(true);
    setDeleteError('');
    try {
      await api.deleteSetup(confirm.id);
      setSetups(list => (list ?? []).filter(x => x.id !== confirm.id));
      setConfirm(null);
      toast('success', 'Setup deleted. Its finds are untouched.');
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Could not delete.');
    } finally {
      setBusy(false);
    }
  };

  if (editing) return (
    <SetupEditor setup={editing.setup} initial={editing.form} products={products} onClose={() => setEditing(null)} onSaved={(saved, created) => {
      setSetups(list => (created ? [...(list ?? []), saved] : (list ?? []).map(x => (x.id === saved.id ? saved : x))));
      setEditing(null);
      toast('success', saved.status === 'published' ? 'Setup saved. The live site updates within a minute.' : 'Setup saved as a draft.');
    }} />
  );

  return (
    <>
      <PageHeader title="Setups" subtitle="Rooms made from your finds. Add a photo, mark where each find is, and publish. The first one is shown large on the home page."
        actions={<>
          <button type="button" className="btn !px-3" onClick={load} aria-label="Reload"><RefreshCw className="w-4 h-4" /></button>
          <button type="button" className="btn btn-primary" disabled={!setups} onClick={() => open(null, blankSetup)}><Plus className="w-4 h-4" /> New setup</button>
        </>} />
      {error ? (
        <div role="alert" className="panel p-6 text-center"><p className="font-bold mb-3">{error}</p><button type="button" className="btn btn-sun" onClick={load}>Try again</button></div>
      ) : !setups ? (
        <div className="space-y-3" aria-busy="true">{Array.from({ length: 3 }, (_, i) => <div key={i} className="panel h-28" />)}</div>
      ) : (
        <>
          {setups.length === 0 && <div className="panel p-8 text-center"><p className="font-bold">No setups yet.</p><p className="text-sm text-muted-fg mt-2">Start with an empty one, or use an idea below. Nothing is visible until you publish it.</p></div>}
          {setups.length > 0 && (
            <ol className="panel overflow-hidden">
              {setups.map((s, i) => {
                const n = live(s), visible = s.status === 'published' && n > 0;
                return (
                  <li key={s.id} className="flex flex-wrap items-center gap-4 px-4 py-3 border-b border-line last:border-0">
                    <span className="setup-row__photo"><SetupPhoto setup={s} finds={s.items.flatMap(x => byId.get(x.productId) ?? [])} /></span>
                    <div className="min-w-0 flex-1 basis-56">
                      <p className="font-bold break-words">{s.title}{i === 0 && visible && <span className="text-sm font-normal text-muted-fg"> · large on the home page</span>}</p>
                      <p className="text-sm text-muted-fg">{ROOMS[s.room].name} · {s.items.length} {s.items.length === 1 ? 'find' : 'finds'}{n !== s.items.length ? ` (${n} published)` : ''}{!s.photoUrl && ' · no photo yet'}</p>
                    </div>
                    <span className={`chip ${visible ? '!bg-sky !text-on-sky !border-line' : ''}`}>{visible ? 'On the site' : s.status === 'published' ? 'Published, no live finds' : 'Draft'}</span>
                    <div className="flex gap-1 ml-auto">
                      <button type="button" className="btn btn-ghost !px-2" disabled={i === 0} aria-label={`Move ${s.title} up`} onClick={() => void move(i, -1)}><ArrowUp className="w-4 h-4" /></button>
                      <button type="button" className="btn btn-ghost !px-2" disabled={i === setups.length - 1} aria-label={`Move ${s.title} down`} onClick={() => void move(i, 1)}><ArrowDown className="w-4 h-4" /></button>
                      {visible && <a className="btn btn-ghost !px-2" href={setupPath(s.slug)} target="_blank" rel="noopener" aria-label={`View ${s.title} on the site`}><ExternalLink className="w-4 h-4" /></a>}
                      <button type="button" className="btn btn-ghost !px-2" aria-label={`Edit ${s.title}`} onClick={() => open(s, fromSetup(s))}><Pencil className="w-4 h-4" /></button>
                      <button type="button" className="btn btn-ghost !px-2 text-danger" aria-label={`Delete ${s.title}`} onClick={() => setConfirm(s)}><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <section className="mt-8" aria-labelledby="ideas-title">
            <h2 id="ideas-title" className="text-lg font-bold !font-sans !normal-case !tracking-normal">Start from an idea</h2>
            <p className="text-sm text-muted-fg mt-1">Fills in the words and adds the finds you already have for it. Change anything before you save.</p>
            <ul className="flex flex-wrap gap-2 mt-3">
              {SETUP_IDEAS.filter(idea => !setups.some(s => s.title === idea.title)).map(idea => <li key={idea.title}><button type="button" className="btn" onClick={() => start(idea)}><Plus className="w-4 h-4" aria-hidden="true" /> {idea.title}</button></li>)}
            </ul>
          </section>
        </>
      )}
      <ConfirmDialog open={confirm !== null} title={`Delete “${confirm?.title ?? ''}”?`} danger busy={busy} confirmLabel="Delete setup"
        message={<>This removes the setup, its page and its uploaded photo. The finds in it stay in your store. {deleteError && <p role="alert" className="field-error mt-3">{deleteError}</p>}</>}
        onClose={() => { setConfirm(null); setDeleteError(''); }} onConfirm={remove} />
    </>
  );
}
