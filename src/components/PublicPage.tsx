import { GridSkeleton } from './Skeletons';
import { Link } from 'react-router';
import type { Shelf } from '../../shared/shelves';
import type { ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { Footer, Announcement } from './SiteChrome';
import { Navbar } from './Navbar';

/** Nav, footer and the padded main column shared by every page except the home page. */
export function PublicPage({ children, wide = false, browseShelves }: { browseShelves?: Shelf[]; children: ReactNode; /** Pages that manage their own side padding. */ wide?: boolean }) {
  return (
    <div className="relative min-h-screen flex flex-col">
      <Navbar browseShelves={browseShelves} />
      <main id="main" tabIndex={-1} className={`public-page relative flex-1 w-full max-w-[var(--page-max)] mx-auto pb-20 ${wide ? 'pt-[var(--nav-height,96px)]' : 'px-[var(--page-gutter)] pt-[calc(var(--nav-height,96px)+40px)]'}`}>
        {children}
      </main>
      <Footer />
      <Announcement />
    </div>
  );
}

/** Loading, failed and empty catalog, for pages that show finds. Null once there are finds to show. */
export function CatalogStatus({ products, error, retry, empty }: { products: readonly unknown[] | null; error: string; retry: () => void; empty: string }) {
  if (error) {
    return (
      <div role="alert" className="panel p-8 max-w-md mx-auto text-center my-12">
        <h2 className="text-4xl">Catalog unavailable</h2>
        <p className="text-sm text-muted-fg mt-3 mb-6">We couldn’t load the finds. {error}</p>
        <button type="button" className="btn btn-primary" onClick={retry}><RefreshCw className="w-4 h-4" aria-hidden="true" /> Try again</button>
      </div>
    );
  }
  if (!products) return <GridSkeleton className="my-8" />;
  return products.length ? null : (
    <div className="panel px-5 py-8 sm:p-12 max-w-xl mx-auto text-center my-12">
      <img src="/art/video-concept/raccoon-picks-box-720.webp" alt="" width={604} height={720} decoding="async" draggable={false} className="mx-auto h-36 w-auto mb-4 select-none" />
      <h2 className="text-4xl">{empty}</h2>
      <p className="text-muted-fg mt-3">Check back for new finds or catch up on the latest stories.</p>
      <Link to="/articles" className="btn btn-primary mt-5">Read the journal</Link>
    </div>
  );
}
