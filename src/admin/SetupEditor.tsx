import { useSettled } from '../lib/useSettled';
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { useBlocker } from 'react-router';
import { ArrowDown, ArrowLeft, ArrowUp, Crosshair, ImagePlus, Plus, X } from 'lucide-react';
import { api, HttpError } from '../lib/api';
import { PageHeader } from './AdminLayout';
import { IMAGE_TYPES, imageProblem, uploadImage, uploadMessage } from './uploadImage';
import { ConfirmDialog } from '../components/Dialog';
import { ProductImage } from '../components/ProductImage';
import { cardTitle } from '../lib/discovery';
import { MAX_SETUP_FINDS, setupPath, type Setup, type SetupItem } from '../../shared/setups';
import { setupInputSchema, type SetupInput } from '../../shared/setupSchema';
import { ROOMS, ROOM_KEYS, type Room } from '../../shared/shelves';
import type { Product } from '../../shared/types';

export type SetupForm = SetupInput;
export const blankSetup: SetupForm = { title: '', line: '', story: '', room: 'desk', photoUrl: null, photoPublicId: null, photoAlt: '', status: 'draft', items: [] };
export const fromSetup = ({ title, line, story, room, photoUrl, photoPublicId, photoAlt, status, items }: Setup): SetupForm => ({ title, line, story, room, photoUrl, photoPublicId, photoAlt, status, items });

const clamp = (n: number) => Math.round(Math.min(98, Math.max(2, n)) * 10) / 10;

export function SetupEditor({ setup, initial, products, onClose, onSaved }: {
  setup: Setup | null; initial: SetupForm; products: readonly Product[]; onClose: () => void; onSaved: (setup: Setup, created: boolean) => void;
}) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [upload, setUpload] = useState<number | null>(null);
  const [photoError, setPhotoError] = useState('');
  const [placing, setPlacing] = useState<string | null>(null);
  const [discard, setDiscard] = useState(false);
  const [search, setSearch] = useState('');
  const term = useSettled(search, 180);
  const busy = useRef(false);
  const summary = useRef<HTMLParagraphElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const done = useRef(false);

  const byId = useMemo(() => new Map(products.map(p => [p.id, p])), [products]);
  const available = useMemo(() => {
    const q = term.trim().toLowerCase(), used = new Set(form.items.map(i => i.productId));
    return products.filter(p => !used.has(p.id) && p.status !== 'archived' && (!q || `${p.title} ${p.productType ?? ''} ${p.category}`.toLowerCase().includes(q)));
  }, [products, form.items, term]);
  const changed = JSON.stringify(form) !== JSON.stringify(setup ? fromSetup(setup) : blankSetup);

  // Leaving with unsaved work asks first, whichever way the owner leaves.
  const blocker = useBlocker(() => changed && !done.current);
  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => { if (!done.current) e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changed]);

  const set = <K extends keyof SetupForm>(key: K, value: SetupForm[K]) => setForm(f => ({ ...f, [key]: value }));
  const setItem = (id: string, part: Partial<SetupItem>) => setForm(f => ({ ...f, items: f.items.map(i => (i.productId === id ? { ...i, ...part } : i)) }));
  const move = (index: number, by: -1 | 1) => setForm(f => { const items = [...f.items]; items.splice(index + by, 0, ...items.splice(index, 1)); return { ...f, items }; });
  /** A new photo makes the old points meaningless, so they are cleared with it. */
  const setPhoto = (photoUrl: string | null, photoPublicId: string | null) => { setPlacing(null); setForm(f => ({ ...f, photoUrl, photoPublicId, items: f.items.map(i => ({ ...i, x: null, y: null })) })); };

  const pick = async (chosen: File | undefined) => {
    if (!chosen || upload !== null) return;
    const problem = imageProblem(chosen);
    setPhotoError(problem ?? '');
    if (problem) return;
    setUpload(0);
    try {
      const { url, publicId } = await uploadImage(chosen, setUpload);
      setPhoto(url, publicId);
    } catch (e) {
      setPhotoError(uploadMessage(e));
    } finally {
      setUpload(null);
      if (file.current) file.current.value = '';
    }
  };

  const at = (e: { clientX: number; clientY: number }) => {
    const box = photo.current!.getBoundingClientRect();
    return { x: clamp((e.clientX - box.left) * 100 / box.width), y: clamp((e.clientY - box.top) * 100 / box.height) };
  };
  const place = (e: PointerEvent<HTMLElement>) => {
    if (!placing) return;
    setItem(placing, at(e));
    // Go on to the next find without a point, so a whole photo can be marked in one go.
    const from = form.items.findIndex(i => i.productId === placing);
    const next = [...form.items.slice(from + 1), ...form.items.slice(0, from)].find(i => i.x === null);
    setPlacing(next?.productId ?? null);
  };
  const nudge = (e: KeyboardEvent, item: SetupItem) => {
    const by = e.shiftKey ? 5 : 1;
    const step = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, -by], ArrowDown: [0, by] }[e.key];
    if (!step) return;
    e.preventDefault();
    setItem(item.productId, { x: clamp(item.x! + step[0]!), y: clamp(item.y! + step[1]!) });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy.current || upload !== null) return;
    const parsed = setupInputSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0] ?? 'form')] ??= issue.message;
      setErrors(next);
      requestAnimationFrame(() => (document.querySelector<HTMLElement>('[data-setup-form] [aria-invalid="true"]') ?? summary.current)?.focus());
      return;
    }
    busy.current = true;
    setSaving(true);
    setErrors({});
    try {
      const saved = setup ? await api.updateSetup(setup.id, parsed.data) : await api.createSetup(parsed.data);
      done.current = true;
      onSaved(saved, !setup);
    } catch (err) {
      setErrors(err instanceof HttpError && Object.keys(err.fields).length ? Object.fromEntries(Object.entries(err.fields).map(([k, v]) => [k.split('.')[0]!, v])) : { form: err instanceof Error ? err.message : 'Could not save.' });
      requestAnimationFrame(() => summary.current?.focus());
    } finally {
      busy.current = false;
      setSaving(false);
    }
  };

  const props = (key: keyof SetupForm) => ({ id: `s-${key}`, className: 'field', 'aria-invalid': errors[key] ? true : undefined, 'aria-describedby': errors[key] ? `se-${key}` : undefined });
  const err = (key: string) => errors[key] && <p id={`se-${key}`} className="field-error">{errors[key]}</p>;
  const placingFind = placing ? byId.get(placing) : undefined;

  return (
    <>
      <PageHeader title={setup ? 'Edit setup' : 'New setup'} subtitle={setup ? `${setupPath(setup.slug)} · the address stays the same if you rename it.` : 'The page address is made from the title when you save.'}
        actions={<button type="button" className="btn" onClick={() => (changed ? setDiscard(true) : onClose())}><ArrowLeft className="w-4 h-4" aria-hidden="true" /> All setups</button>} />
      <form onSubmit={submit} noValidate data-setup-form aria-busy={saving} className="setup-editor">
        {Object.keys(errors).length > 0 && <p ref={summary} tabIndex={-1} role="alert" className="field-error setup-editor__wide">{errors.form ?? 'Please check the highlighted fields. Your changes are still here.'}</p>}

        <section className="panel p-5" aria-labelledby="se-photo">
          <h2 id="se-photo" className="setup-editor__title">1. Photo</h2>
          <p className="text-sm text-muted-fg">Your own photo of the room, or one you may use. Wide photos (about 1600 × 1000 or larger) look best. Without one, the page shows your finds’ own photos side by side.</p>
          {form.photoUrl ? (
            <>
              <p className={`setup-editor__hint ${placing ? 'is-on' : ''}`} role="status">{placingFind ? `Click the photo where “${cardTitle(placingFind.title)}” is.` : form.items.length ? 'Press “Mark on photo” beside a find, then click the photo. Drag a point to move it, or use the arrow keys.' : 'Add finds in step 3, then mark them here.'}</p>
              <div ref={photo} className={`setup-editor__photo ${placing ? 'is-placing' : ''}`} onPointerDown={place}>
                <img src={form.photoUrl} alt="" referrerPolicy="no-referrer" draggable={false} onLoad={() => setPhotoError('')} onError={() => setPhotoError('That photo could not be loaded. Check the address or upload it again.')} />
                {form.items.map((item, i) => item.x !== null && (
                  <button key={item.productId} type="button" className="setup-editor__point" style={{ left: `${item.x}%`, top: `${item.y}%` }}
                    aria-label={`Point ${i + 1}: ${byId.get(item.productId)?.title ?? 'find'}. Arrow keys move it.`} title={cardTitle(byId.get(item.productId)?.title ?? '')}
                    onKeyDown={e => nudge(e, item)}
                    onPointerDown={e => { if (placing) return; e.stopPropagation(); e.currentTarget.setPointerCapture(e.pointerId); }}
                    onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) setItem(item.productId, at(e)); }}>{i + 1}</button>
                ))}
              </div>
            </>
          ) : <div className="setup-editor__empty"><ImagePlus className="w-10 h-10" aria-hidden="true" /></div>}
          {upload !== null && <p role="status" className="text-sm font-bold mt-3">Uploading… {upload}%</p>}
          {photoError && <p role="alert" className="field-error">{photoError}</p>}
          {err('photoUrl')}{err('photoPublicId')}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <input ref={file} type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" id="s-file" tabIndex={-1} aria-hidden="true" onChange={e => void pick(e.target.files?.[0])} />
            <button type="button" className="btn btn-sun" disabled={upload !== null} onClick={() => file.current?.click()}><ImagePlus className="w-4 h-4" aria-hidden="true" /> {form.photoUrl ? 'Replace photo' : 'Upload a photo'}</button>
            {form.photoUrl && <button type="button" className="btn" onClick={() => setPhoto(null, null)}>Remove photo</button>}
          </div>
          <details className="mt-3" open={!!errors.photoUrl || undefined}>
            <summary className="cursor-pointer text-sm font-bold py-2">Or paste an image address</summary>
            <input {...props('photoUrl')} aria-label="Image address" inputMode="url" placeholder="https://…" value={form.photoPublicId ? '' : form.photoUrl ?? ''} onChange={e => setPhoto(e.target.value.trim() || null, null)} />
          </details>
          {form.photoUrl && (
            <div className="mt-3">
              <label htmlFor="s-photoAlt" className="field-label">What the photo shows</label>
              <input {...props('photoAlt')} maxLength={200} placeholder="A white desk by a window with a black keyboard" value={form.photoAlt} onChange={e => set('photoAlt', e.target.value)} />
              <p className="text-sm text-muted-fg mt-1">For people who use a screen reader.</p>
            </div>
          )}
        </section>

        <div className="space-y-5 min-w-0">
          <section className="panel p-5 space-y-4" aria-labelledby="se-words">
            <h2 id="se-words" className="setup-editor__title">2. Words</h2>
            <div><label htmlFor="s-title" className="field-label">Title</label><input {...props('title')} maxLength={80} placeholder="The clean desk" value={form.title} onChange={e => set('title', e.target.value)} />{err('title')}</div>
            <div><label htmlFor="s-line" className="field-label">One line</label><input {...props('line')} maxLength={160} placeholder="Daylight, one screen, no visible cables." value={form.line} onChange={e => set('line', e.target.value)} />{err('line')}</div>
            <div><label htmlFor="s-story" className="field-label">More about it (optional)</label><textarea {...props('story')} rows={3} maxLength={600} value={form.story} onChange={e => set('story', e.target.value)} /><p className="text-sm text-muted-fg mt-1">Shown on its own page only. {form.story.length}/600</p>{err('story')}</div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div><label htmlFor="s-room" className="field-label">Room</label><select {...props('room')} value={form.room} onChange={e => set('room', e.target.value as Room)}>{ROOM_KEYS.map(r => <option key={r} value={r}>{ROOMS[r].name}</option>)}</select></div>
              <div><label htmlFor="s-status" className="field-label">Status</label><select {...props('status')} value={form.status} onChange={e => set('status', e.target.value as SetupForm['status'])}><option value="draft">Draft (hidden)</option><option value="published">Published</option></select></div>
            </div>
          </section>

          <section className="panel p-5" aria-labelledby="se-finds">
            <h2 id="se-finds" className="setup-editor__title">3. Finds <span className="text-sm font-normal text-muted-fg">{form.items.length}/{MAX_SETUP_FINDS}</span></h2>
            <p className="text-sm text-muted-fg">Only mark a find on the photo if that exact thing is in it. Others can stay in the list without a point.</p>
            {err('items')}
            {form.items.length > 0 && (
              <ol className="mt-3">
                {form.items.map((item, i) => {
                  const p = byId.get(item.productId);
                  const name = cardTitle(p?.title ?? 'A find that no longer exists');
                  return (
                    <li key={item.productId} className={`setup-editor__find ${placing === item.productId ? 'is-placing' : ''}`}>
                      <span className="setup-editor__number" aria-hidden="true">{i + 1}</span>
                      <span className="thumb"><ProductImage src={p?.imageUrl ?? ''} fit={p?.imageFit} title={name} compact /></span>
                      <div className="min-w-0">
                        <p className="font-semibold break-words">{name}{p && p.status !== 'published' && <span className="chip ml-2">{p.status}: hidden</span>}</p>
                        <input className="field mt-2" aria-label={`Why ${name} is here`} maxLength={160} placeholder="Why it is here (optional)" value={item.note} onChange={e => setItem(item.productId, { note: e.target.value })} />
                        <div className="flex flex-wrap gap-1 mt-2">
                          {form.photoUrl && <button type="button" className="btn !min-h-9 !text-sm" aria-pressed={placing === item.productId} onClick={() => { const on = placing !== item.productId; setPlacing(on ? item.productId : null); if (on) photo.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' }); }}><Crosshair className="w-4 h-4" aria-hidden="true" /> {placing === item.productId ? 'Click the photo…' : item.x === null ? 'Mark on photo' : 'Move point'}</button>}
                          {item.x !== null && <button type="button" className="btn !min-h-9 !text-sm" onClick={() => setItem(item.productId, { x: null, y: null })}>Remove point</button>}
                          <span className="flex">
                          <button type="button" className="btn btn-ghost !min-h-9 !px-2" disabled={i === 0} aria-label={`Move ${name} up`} onClick={() => move(i, -1)}><ArrowUp className="w-4 h-4" /></button>
                          <button type="button" className="btn btn-ghost !min-h-9 !px-2" disabled={i === form.items.length - 1} aria-label={`Move ${name} down`} onClick={() => move(i, 1)}><ArrowDown className="w-4 h-4" /></button>
                          <button type="button" className="btn btn-ghost !min-h-9 !px-2" aria-label={`Remove ${name} from this setup`} onClick={() => { if (placing === item.productId) setPlacing(null); set('items', form.items.filter(x => x !== item)); }}><X className="w-4 h-4" /></button>
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
            <label htmlFor="s-search" className="field-label mt-5">Add a find</label>
            <input id="s-search" type="search" className="field" placeholder="Search your products…" value={search} onChange={e => setSearch(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') e.preventDefault(); }} />
            {form.items.length >= MAX_SETUP_FINDS ? <p className="text-sm text-muted-fg mt-2">This setup is full.</p> : !available.length ? (
              <p className="text-sm text-muted-fg mt-2">{!products.length ? 'Add products first, then use them here.' : search.trim() ? 'No other products match.' : 'Every product is already in this setup.'}</p>
            ) : (
              <ul className="mt-2 panel-sm max-h-72 overflow-y-auto" aria-label="Products you can add">
                {available.map(p => (
                  <li key={p.id} className="flex items-center gap-3 px-3 py-2 border-b border-line last:border-0">
                    <span className="thumb w-10 h-10"><ProductImage src={p.imageUrl} fit={p.imageFit} title={p.title} compact lazy /></span>
                    <span className="min-w-0 flex-1 text-sm break-words">{cardTitle(p.title)}{p.status !== 'published' && <span className="text-muted-fg"> · {p.status}</span>}</span>
                    <button type="button" className="btn !min-h-11" aria-label={`Add ${p.title}`} onClick={() => set('items', [...form.items, { productId: p.id, x: null, y: null, note: '' }])}><Plus className="w-4 h-4" /> Add</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="setup-editor__save">
          <span className="text-sm text-muted-fg" role="status">{changed ? 'Unsaved changes' : 'Nothing changed yet'}</span>
          <button type="submit" className="btn btn-primary" disabled={saving || upload !== null || !changed}>{saving ? 'Saving…' : form.status === 'published' ? 'Save and publish' : 'Save draft'}</button>
        </div>
      </form>
      <ConfirmDialog open={discard || blocker.state === 'blocked'} title="Discard your changes?" danger confirmLabel="Discard changes" message="This setup has changes that are not saved yet."
        onClose={() => { setDiscard(false); blocker.reset?.(); }} onConfirm={() => { done.current = true; if (blocker.state === 'blocked') blocker.proceed(); else onClose(); }} />
    </>
  );
}
