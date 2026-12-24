import { useLayoutEffect, useRef, useState } from 'react';
import { Check, Play, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { actionDuration, actionProgress, petActions, defaultPet, nameLimit, outfits, petName, versions, type PetLook, type PetProfile } from '../lib/scout';
import { drawScout } from '../lib/scoutArt';
import { skins } from '../lib/scoutVersions';
import { Dialog } from './Dialog';

interface Props {
  frozen: boolean;
  profile: PetProfile;
  onSave: (value: PetProfile) => void;
  onClose: () => void;
}

const pose = { seconds: 0, gazeX: 1, gazeY: 0, route: null, stride: 0, helloAt: -Infinity, landing: -Infinity, drag: null, until: 0 };

/** One still picture of a pet, for the version buttons. */
function PetPicture({ outfit, version, skin }: PetLook) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) drawScout(ctx, { ...pose, t: 1000, still: true }, { outfit, version, skin });
  }, [outfit, version, skin]);
  return <canvas ref={canvas} width="64" height="64" aria-hidden="true" />;
}

export function PetWardrobe({ frozen, profile, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(profile);
  const [replay, setReplay] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const name = petName(draft.name);
  const index = outfits.indexOf(draft.outfit);
  const { outfit, version, skin } = draft;

  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const start = performance.now();
    let timer = 0;
    const preview = () => {
      const elapsed = frozen ? 0 : performance.now() - start;
      drawScout(ctx, { ...pose, action: actionProgress(elapsed), t: 1000 + elapsed, still: frozen }, { outfit, version, skin });
      if (!frozen && elapsed < actionDuration) timer = window.setTimeout(preview, 60);
    };
    preview();
    return () => clearTimeout(timer);
  }, [outfit, version, skin, frozen, replay]);

  const move = (step: number) => setDraft({ ...draft, outfit: outfits[(index + step + outfits.length) % outfits.length]! });

  return <Dialog open title="Make it yours" onClose={onClose}>
    <form className="pet-wardrobe" onSubmit={event => {
      event.preventDefault();
      if (name) onSave({ ...draft, name });
    }}>
      <div className="pet-stage" data-frozen={frozen}>
        <canvas key={`${version}${skin}${outfit}`} ref={canvas} width="64" height="64" aria-hidden="true" />
      </div>
      {!frozen && <button className="pet-replay" type="button" onClick={() => setReplay(value => value + 1)}>
        <Play size={15} />{petActions[outfit]}
      </button>}

      <fieldset>
        <legend>Version</legend>
        <div className="pet-versions">
          {versions.map(v => (
            <button key={v} type="button" aria-pressed={v === version} onClick={() => { if (v !== version) setDraft({ ...draft, version: v, skin: 0 }); }}>
              <PetPicture outfit="Original" version={v} skin={v === version ? skin : 0} />{v}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Skin</legend>
        <div className="pet-skins">
          {skins[version].map((s, i) => (
            <button key={s.name} type="button" aria-pressed={i === skin} onClick={() => setDraft({ ...draft, skin: i })}><i style={{ background: s.swatch }} aria-hidden="true" />{s.name}</button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Outfit</legend>
        <div className="pet-picker">
          <button type="button" aria-label="Previous outfit" onClick={() => move(-1)}><ChevronLeft /></button>
          <strong aria-live="polite" aria-atomic="true">{outfit === 'Original' ? 'No outfit' : outfit} <small>{index + 1} / {outfits.length}</small></strong>
          <button type="button" aria-label="Next outfit" onClick={() => move(1)}><ChevronRight /></button>
        </div>
      </fieldset>

      <label htmlFor="pet-name">Pet name</label>
      <input id="pet-name" autoComplete="off" maxLength={nameLimit} value={draft.name}
        onFocus={e => e.currentTarget.select()} aria-invalid={!name} aria-describedby="pet-help"
        onChange={e => setDraft({ ...draft, name: e.target.value })} />
      <p id="pet-help" role="status">{name ? 'Saved in this browser only.' : 'Enter a name with a letter, number or symbol.'}</p>
      <div className="pet-wardrobe__foot">
        <button className="btn btn-ghost" type="button" onClick={() => setDraft(defaultPet)}><RotateCcw size={16} /> Reset</button>
        <button className="btn btn-primary" type="submit" disabled={!name}><Check size={18} /> Save</button>
      </div>
    </form>
  </Dialog>;
}
