import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { X } from 'lucide-react';
import { SectionLabel } from './cine';
import { useSiteText } from '../lib/siteText';
import { useCatalog } from '../lib/useCatalog';
import { inAisle, shelfList } from '../lib/shelfList';
import { AISLES } from '../../shared/shelves';
import { roomText, shelfText } from '../../shared/siteText';
import { openRooms } from '../../shared/rooms';
import { useSetups } from '../lib/useSetups';

const footerLink = 'inline-flex min-h-11 items-center font-display text-xl hover:text-red transition-colors';

export function Footer() {
  const text = useSiteText();
  // Reads what the page already loaded; the footer never fetches the catalog on its own.
  const { products } = useCatalog({ enabled: false });
  const shelves = useMemo(() => shelfList(products ?? []), [products]);
  const { setups } = useSetups({ enabled: false });
  const rooms = useMemo(() => openRooms(products ?? [], setups), [products, setups]);
  return (
    <footer className="mt-auto bg-[var(--stage-bg)] text-[var(--stage-fg)] relative" data-morph-root>
      <div className="h-[3px] bg-[var(--cd-red-500)]" aria-hidden="true" />
      {/* The crimson wordmark band carries most of the page's 10% accent. */}
      <div className="cd-footer__brand">
        <div className="max-w-[var(--page-max)] mx-auto px-[var(--page-gutter)]">
          <p className="font-display text-[clamp(64px,15vw,220px)] leading-[.8] whitespace-nowrap text-center">Raccoon<span className="cd-footer__hub"> Hub</span></p>
        </div>
      </div>
      <div className="max-w-[var(--page-max)] mx-auto px-[var(--page-gutter)]">
        <div className="cd-footer__details">
          <div data-morph="move">
            <SectionLabel>About</SectionLabel>
            <p className="mt-4 text-sm text-[var(--stage-muted)] max-w-xs">{text.footerIdea}</p>
          </div>
          <nav aria-label="Site" className="cd-footer__nav" data-morph="move">
            {(['desk', 'home'] as const).map(aisle => {
              const list = inAisle(shelves, aisle);
              return list.length > 0 && (
                <div key={aisle}>
                  <SectionLabel trail={false}>{AISLES[aisle]}</SectionLabel>
                  <ul>{list.map(({ key }) => <li key={key}><Link to={`/browse?shelf=${key}`} className={footerLink}>{shelfText(text, key).name}</Link></li>)}</ul>
                </div>
              );
            })}
            {rooms.length > 1 && (
              <div>
                <SectionLabel trail={false}>Rooms</SectionLabel>
                <ul>{rooms.map(({ key }) => <li key={key}><Link to={`/rooms/${key}`} className={footerLink}>{roomText(text, key).name}</Link></li>)}</ul>
              </div>
            )}
            <div>
              <SectionLabel trail={false}>Explore</SectionLabel>
              <ul>
                <li><Link to="/browse" className={footerLink}>All finds</Link></li>
                <li><Link to="/setups" className={footerLink}>Setups</Link></li>
                <li><Link to="/finder" className={footerLink}>Help me choose</Link></li>
                <li><Link to="/articles" className={footerLink}>Journal</Link></li>
              </ul>
            </div>
          </nav>
          <div className="text-sm text-[var(--stage-muted)]" data-morph="move">
            <SectionLabel className="text-[var(--stage-fg)]">Information</SectionLabel>
            <p className="mt-4">Prices and availability are shown on Amazon and may change.</p>
            <details className="mt-2">
              <summary className="cursor-pointer py-3">Privacy and saved lists</summary>
              <p>Your lists are kept in this browser. A shared link includes the list name and product references. Anyone with the link can see that copy. We record outbound product clicks. Amazon handles purchases on its site.</p>
            </details>
            <Link to="/admin" className="inline-flex min-h-11 items-center mt-1 eyebrow text-[var(--stage-muted)] hover:text-[var(--stage-fg)]">Owner sign-in</Link>
          </div>
          <div className="cd-footer__mascot">
            <img src="/art/video-concept/raccoon-closing-heart.webp" srcSet="/art/video-concept/raccoon-closing-heart-720.webp 676w, /art/video-concept/raccoon-closing-heart.webp 1200w" sizes="(max-width: 639px) 270px, (max-width: 1023px) 340px, 31vw" alt="" aria-hidden="true" loading="lazy" decoding="async" draggable={false} />
          </div>
        </div>
      </div>
      <div className="border-t border-[var(--stage-line)]">
        <p className="max-w-[var(--page-max)] mx-auto px-[var(--page-gutter)] py-5 text-xs text-[var(--stage-muted)]">
          <strong className="text-[var(--stage-fg)] font-semibold">Disclosure:</strong> As an Amazon Associate I earn from qualifying purchases.
          {' '}· © {new Date().getFullYear()} Raccoon Hub
        </p>
      </div>
    </footer>
  );
}

const DISMISS_KEY = 'rh-announcement-dismissed';

/**
 * Owner announcement from Site text: a small banner pinned to the bottom of the page.
 * Hidden when the text is empty; a visitor can close it for the rest of the visit
 * (until the owner changes the text).
 */
export function Announcement() {
  const { announcement, announcementLink } = useSiteText();
  const [dismissed, setDismissed] = useState<string | null>(() => {
    try { return sessionStorage.getItem(DISMISS_KEY); } catch { return null; }
  });
  if (!announcement || dismissed === announcement) return null;

  const close = () => {
    setDismissed(announcement);
    try { sessionStorage.setItem(DISMISS_KEY, announcement); } catch { /* private mode: closes for this page only */ }
  };
  const label = <>{announcement}{announcementLink && <span aria-hidden="true"> →</span>}</>;
  const linkClass = 'min-w-0 flex-1 py-2 text-sm font-semibold underline-offset-4 hover:underline';

  return (
    <aside aria-label="Announcement" className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4 pointer-events-none">
      <div className="pointer-events-auto flex max-w-xl items-center gap-2 rounded-full bg-ink text-white pl-5 pr-1.5 shadow-lg border border-white/15">
        {!announcementLink ? <p className="min-w-0 flex-1 py-2 text-sm font-semibold">{announcement}</p>
          : announcementLink.startsWith('/') ? <Link to={announcementLink} className={linkClass}>{label}</Link>
          : <a href={announcementLink} target="_blank" rel="noopener noreferrer" className={linkClass}>{label}</a>}
        <button type="button" onClick={close} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-white/10" aria-label="Close announcement">
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
