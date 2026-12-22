import { useLayoutEffect, useRef, useState } from 'react';
import { Check, Play, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { actionDuration, actionProgress, petActions, defaultPet, nameLimit, outfits, petName, type PetProfile } from '../lib/scout';
import { drawScout } from '../lib/scoutArt';
import { Dialog } from './Dialog';

interface Props {
  frozen: boolean;
  profile: PetProfile;
  onSave: (value: PetProfile) => void;
  onClose: () => void;
}

export function PetWardrobe({ frozen, profile, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(profile);
  const [replay, setReplay] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const name = petName(draft.name);
  const index = outfits.indexOf(draft.outfit);

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const start = performance.now();
    let timer = 0;
    const preview = () => {
      const elapsed = frozen ? 0 : performance.now() - start;
      drawScout(ctx, {
        action: actionProgress(elapsed), t: 1000 + elapsed, seconds: 0, gazeX: 1, gazeY: 0, route: null, stride: 0, helloAt: -Infinity,
        landing: -Infinity, drag: null, still: frozen, until: 0,
      }, draft.outfit);
      if (!frozen && elapsed < actionDuration) timer = window.setTimeout(preview, 60);
    };
    preview();
    return () => clearTimeout(timer);
  }, [draft.outfit, frozen, replay]);

  function move(step: number) {
    const outfit = outfits[(index + step + outfits.length) % outfits.length]!;
    setDraft({ ...draft, outfit });
  }

  return <Dialog open title="Make it yours" onClose={onClose}>
    <form className="pet-wardrobe" onSubmit={event => {
      event.preventDefault();
      if (name) onSave({ name, outfit: draft.outfit });
    }}>
      <div className="pet-stage" data-frozen={frozen}>
        <canvas key={draft.outfit} ref={canvas} width="64" height="64" aria-hidden="true" />
      </div>
      <div className="pet-picker">
        <button type="button" aria-label="Previous outfit" onClick={() => move(-1)}><ChevronLeft /></button>
        <strong aria-live="polite" aria-atomic="true">{draft.outfit} <small>{index + 1} / {outfits.length}</small></strong>
        <button type="button" aria-label="Next outfit" onClick={() => move(1)}><ChevronRight /></button>
      </div>
      {!frozen && <button className="pet-replay" type="button" onClick={() => setReplay(value => value + 1)}>
        <Play size={15} />{petActions[draft.outfit]}
      </button>}
      <label htmlFor="pet-name">Pet name</label>
      <input id="pet-name" autoComplete="off" maxLength={nameLimit} value={draft.name}
        onFocus={e => e.currentTarget.select()} aria-invalid={!name} aria-describedby="pet-help"
        onChange={e => setDraft({ ...draft, name: e.target.value })} />
      <p id="pet-help" role="status">{name ? 'Saved in this browser only.' : 'Enter a name with a letter, number or symbol.'}</p>
      <div className="flex items-center justify-between gap-2">
        <button className="btn btn-ghost" type="button" onClick={() => setDraft(defaultPet)}><RotateCcw size={16} /> Reset</button>
        <button className="btn btn-primary" type="submit" disabled={!name}><Check size={18} /> Save</button>
      </div>
    </form>
  </Dialog>;
}
