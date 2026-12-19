import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion, useIsPresent } from 'motion/react';
import { useDialog } from '../lib/useDialog';
import { usePrefersReducedMotion } from './cine';

/** Accessible modal: labelled, focus-trapped, Escape closes, background inert. */
type DialogProps = {
  open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean; busy?: boolean; animated?: boolean;
};

export function Dialog({ open, animated = false, ...props }: DialogProps) {
  // Presence retains the complete card while it exits, even when the caller clears its selection.
  const content = open ? <DialogContent key="dialog" {...props} animated={animated} /> : null;
  return animated ? <AnimatePresence>{content}</AnimatePresence> : content;
}

function DialogContent({ onClose, title, children, wide = false, busy = false, animated }: Omit<DialogProps, 'open'>) {
  const present = useIsPresent();
  const reducedMotion = usePrefersReducedMotion();
  const moving = !reducedMotion;
  // Sample the opener once, before focus moves into the dialog. A phone
  // sheet rises from the bottom while desktop panels lean toward the opener.
  const [entry] = useState(() => {
    const sheet = typeof window !== 'undefined' && matchMedia('(max-width: 639px)').matches;
    const opener = typeof document !== 'undefined' && document.activeElement?.closest('article, button');
    const box = opener ? opener.getBoundingClientRect() : null;
    const x = box ? Math.max(15, Math.min(85, (box.left + box.width / 2) * 100 / window.innerWidth)) : 50;
    return sheet ? { y: 54, scale: 1, origin: '50% 100%' } : { y: 12, scale: .965, origin: x + '% 50%' };
  });
  const close = () => { if (!busy && present) onClose(); };
  // Keep the focus trap, background isolation and scroll lock until the exit completes.
  const ref = useDialog(true, close);
  useEffect(() => {
    if (present && !busy && ref.current && !ref.current.contains(document.activeElement)) {
      (ref.current.querySelector<HTMLElement>('[data-initial-focus]') || ref.current).focus();
    }
  }, [present, busy, ref]);
  const titleId = `dlg-${title.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      initial={false} animate={{ opacity: 1 }} exit={{ opacity: 1 }}
      onClickCapture={e => { if (!present) { e.preventDefault(); e.stopPropagation(); } }}
      onKeyDownCapture={e => { if (!present && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); } }}>
      <motion.div className="absolute inset-0 bg-black/50" onClick={close} aria-hidden="true"
        initial={moving ? { opacity: 0 } : false} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: moving ? (present ? .2 : .14) : 0 }} />
      <motion.div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
        style={{ transformOrigin: entry.origin }}
        initial={moving ? { opacity: 0, y: entry.y, scale: entry.scale } : false}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: moving ? entry.y * .65 : 0, scale: moving ? (1 + entry.scale) / 2 : 1 }}
        transition={{ duration: moving ? (present ? (animated ? .3 : .2) : .15) : 0, ease: present ? [.22, 1, .36, 1] : [.4, 0, 1, 1] }}
        className={`relative panel !rounded-b-none sm:!rounded-2xl w-full min-w-0 max-w-full ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'} max-h-[92vh] supports-[height:100dvh]:max-h-[92dvh] flex flex-col overflow-hidden`}>
        <div className="shrink-0 flex items-start justify-between gap-4 px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
          <h2 id={titleId} className="min-w-0 text-3xl sm:text-4xl">{title}</h2>
          <button type="button" disabled={busy} onClick={close} aria-label="Close" className="btn btn-ghost shrink-0 !px-3"><X className="w-5 h-5" /></button>
        </div>
        <div className="min-h-0 overflow-y-auto overflow-x-hidden px-5 pb-5 sm:px-6 sm:pb-6">{children}</div>
      </motion.div>
    </motion.div>
  );
}

export function ConfirmDialog({ open, title, message, confirmLabel, danger, busy, onConfirm, onClose }: {
  open: boolean; title: string; message: ReactNode; confirmLabel: string; danger?: boolean; busy?: boolean; onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Dialog open={open} busy={busy} onClose={onClose} title={title}>
      <div className="text-sm text-muted-fg mb-6">{message}</div>
      <div className="flex flex-col-reverse sm:flex-row justify-end gap-3">
        <button type="button" data-initial-focus className="btn" disabled={busy} onClick={onClose}>Cancel</button>
        <button type="button" className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`} disabled={busy} onClick={onConfirm}>
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </Dialog>
  );
}
