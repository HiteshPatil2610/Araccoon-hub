import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUp, Sparkles, X } from 'lucide-react';
import { usePrefersReducedMotion } from './cine';
import { applySuggestion, suggest, wordAt, type SpellDictionary } from '../lib/spellSuggest';

// The catalog search, styled like a chat prompt: visitors type what they want in their own words.
// While they type, words close to the one under the caret appear above the line (completions and
// spelling fixes); arrow keys or the pointer pick one. It is an ARIA combobox with a listbox.

export function SearchPrompt({ value, onChange, dictionary, examples, onSubmit, loading = false }: {
  loading?: boolean;
  value: string;
  onChange: (value: string) => void;
  dictionary: SpellDictionary;
  examples: string[];
  onSubmit: () => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [caret, setCaret] = useState(value.length);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [active, setActive] = useState(-1);
  const reduced = usePrefersReducedMotion();

  const word = useMemo(() => wordAt(value, caret), [value, caret]);
  const options = useMemo(() => (word ? suggest(word.word, dictionary) : []), [word, dictionary]);
  const open = focused && !dismissed && options.length > 0;
  useEffect(() => { setActive(-1); setDismissed(false); }, [word?.word]);

  const pick = (text: string) => {
    if (!word) return;
    const next = applySuggestion(value, word, text);
    onChange(next.text);
    setCaret(next.caret);
    setActive(-1);
    requestAnimationFrame(() => { input.current?.focus(); input.current?.setSelectionRange(next.caret, next.caret); });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    // The list sits above the line with the best match nearest to it, so Up walks into the list.
    if (open && e.key === 'ArrowUp') { e.preventDefault(); setActive(a => Math.min(a + 1, options.length - 1)); return; }
    if (open && e.key === 'ArrowDown') { e.preventDefault(); setActive(a => Math.max(a - 1, -1)); return; }
    if (!open && options.length && focused && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); setDismissed(false); return; }
    if (open && active >= 0 && options[active] && (e.key === 'Enter' || e.key === 'Tab')) { e.preventDefault(); pick(options[active].text); return; }
    if (open && e.key === 'Escape') { e.preventDefault(); setActive(-1); setDismissed(true); return; }
    if (e.key === 'Enter') { e.preventDefault(); onSubmit(); }
  };

  return (
    <div className="ask" data-focused={focused || undefined}>
      <p className="ask__eyebrow" id={`${id}-hint`}>
        <img src="/brand/icon.svg" alt="" width={22} height={22} />
        <span>We dig. <b>You find.</b></span>
        <span className="ask__eyebrow-note">Ask in your own words</span>
      </p>
      <div className="ask__box">
        {open && (
          <div className="ask__pop">
            <p className="ask__pop-hint" aria-hidden="true"><kbd>↑</kbd><kbd>↓</kbd> choose · <kbd>Enter</kbd> pick · <kbd>Esc</kbd> close</p>
            <ul role="listbox" id={`${id}-list`} aria-label={`Words like “${word?.word ?? ''}”`} className="ask__list">
              {options.map((o, i) => (
                <li key={o.text} id={`${id}-opt-${i}`} role="option" aria-selected={i === active}
                  onMouseDown={e => e.preventDefault()} onMouseEnter={() => setActive(i)} onClick={() => pick(o.text)}>
                  <span className="ask__option-text">{o.kind === 'complete' && word ? <><b>{o.text.slice(0, word.word.length)}</b>{o.text.slice(word.word.length)}</> : o.text}</span>
                  <span className="ask__option-kind">{o.kind === 'fix' ? 'Did you mean' : 'Complete'}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Sparkles className="ask__spark" size={22} aria-hidden="true" />
        <div className="ask__field">
          <input ref={input} id="catalog-search" type="search" role="combobox" aria-label="Search finds in your own words"
            aria-describedby={`${id}-hint`} aria-autocomplete="list" aria-expanded={open} aria-controls={open ? `${id}-list` : undefined}
            aria-activedescendant={open && active >= 0 ? `${id}-opt-${active}` : undefined}
            autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" maxLength={100} value={value}
            onChange={e => { onChange(e.target.value); setCaret(e.target.selectionStart ?? e.target.value.length); }}
            onSelect={e => setCaret(e.currentTarget.selectionStart ?? value.length)}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onKeyDown={onKeyDown} />
          {!value && <Ghost examples={examples} still={reduced || focused} />}
        </div>
        {value && <button type="button" className="ask__clear" aria-label="Clear search" onClick={() => { onChange(''); input.current?.focus(); }}><X size={18} /></button>}
        <button type="button" className="ask__go" aria-label="Show the finds" onClick={onSubmit}><ArrowUp size={22} strokeWidth={2.5} /></button>
      </div>
      {!value && loading && !examples.length && <div className="ask__try" aria-hidden="true">
        <span className="placeholder-block w-24 h-10" />
        <span className="placeholder-block w-36 h-10" />
      </div>}
      {!value && examples.length > 0 && (
        <div className="ask__try">
          <span className="ask__try-label">Try</span>
          {examples.map(text => (
            <button key={text} type="button" className="ask__example" onClick={() => { onChange(text); setCaret(text.length); input.current?.focus(); }}>{text}</button>
          ))}
        </div>
      )}
    </div>
  );
}

/** The placeholder types out example searches one after another; still (no typing) when motion is reduced or the field has focus. */
function Ghost({ examples, still }: { examples: string[]; still: boolean }) {
  const lines = examples.length ? examples : ['desk gear', 'something useful for home'];
  const [index, setIndex] = useState(0);
  const [shown, setShown] = useState(still ? lines[0]!.length : 0);
  const [deleting, setDeleting] = useState(false);
  const line = lines[index % lines.length]!;
  useEffect(() => {
    if (still) { setShown(line.length); return; }
    const done = !deleting && shown >= line.length;
    const empty = deleting && shown <= 0;
    const delay = done ? 1800 : empty ? 300 : deleting ? 22 : 55;
    const timer = window.setTimeout(() => {
      if (done) setDeleting(true);
      else if (empty) { setDeleting(false); setIndex(i => i + 1); }
      else setShown(n => n + (deleting ? -1 : 1));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [still, shown, deleting, line]);
  return (
    <span className="ask__ghost" aria-hidden="true">
      {line.slice(0, shown)}{!still && <i className="ask__caret" />}
    </span>
  );
}
