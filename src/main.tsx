import { reportError } from './instrument';
import { MotionConfig } from 'motion/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { PageFrame, PageSkeleton } from './components/PageFrame';
import { RouterProvider } from 'react-router/dom';
import './index.css';
import './components/interactions.css';
import './storefront.css';
import { Storefront } from './pages/Storefront';
import { ToastProvider } from './components/Toasts';
import { SiteTextProvider } from './lib/siteText';
// Entry point only: keep components out of this file so Fast Refresh never re-runs it (that would mount a second root).
import { NotFound } from './pages/NotFound';
import { PageLoadError } from './pages/PageLoadError';

// The owner hub (and the charting library) load only when /admin is visited.
const page = (load: () => Promise<{ Component: React.ComponentType }>) => ({ lazy: load });

// New pages open at the top and Back returns to where the visitor was. Filter changes keep the scroll themselves.
const router = createBrowserRouter([{ element: <PageFrame />, children: [
  { path: '/', element: <Storefront />, ErrorBoundary: PageLoadError },
  { path: '/browse', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Browse')).BrowsePage })) },
  { path: '/find/:slug', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Find')).FindPage })) },
  { path: '/rooms/:room?', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Rooms')).RoomsPage })) },
  { path: '/setups', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Setups')).SetupsPage })) },
  { path: '/setups/:setup', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Setups')).SetupPage })) },
  { path: '/finder', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Finder')).FinderPage })) },
  { path: '/privacy', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Privacy')).PrivacyPage })) },
  { path: '/articles', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Articles')).ArticleList })) },
  { path: '/articles/:slug', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Articles')).ArticlePage })) },
  { path: '/collections/:slug', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Collection')).CollectionPage })) },
  // The visitor's lists and shared-list links: browser-only data, so the static app shell serves them.
  { path: '/stash', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Stash')).StashPage })) },
  { path: '/stash/shared', ErrorBoundary: PageLoadError, HydrateFallback: PageSkeleton, ...page(async () => ({ Component: (await import('./pages/Stash')).SharedListPage })) },
  {
    path: '/admin',
    ErrorBoundary: PageLoadError,
    ...page(async () => ({ Component: (await import('./admin/AdminApp')).default })),
    HydrateFallback: PageSkeleton,
    children: [
      { path: 'login', ...page(async () => ({ Component: (await import('./admin/SignIn')).SignIn })) },
      { path: 'invite', ...page(async () => ({ Component: (await import('./admin/SignIn')).AcceptInvite })) },
      {
        ...page(async () => ({ Component: (await import('./admin/AdminLayout')).AdminLayout })),
        children: [
          { index: true, ...page(async () => ({ Component: (await import('./admin/Overview')).Overview })) },
          { path: 'products', ...page(async () => ({ Component: (await import('./admin/Products')).Products })) },
          { path: 'analytics', ...page(async () => ({ Component: (await import('./admin/Analytics')).Analytics })) },
          { path: 'collections', ...page(async () => ({ Component: (await import('./admin/Collections')).Collections })) },
          { path: 'setups', ...page(async () => ({ Component: (await import('./admin/Setups')).Setups })) },
          { path: 'site-text', ...page(async () => ({ Component: (await import('./admin/SiteText')).SiteTextEditor })) },
          { path: 'usage', ...page(async () => ({ Component: (await import('./admin/Usage')).Usage })) },
          { path: 'activity', ...page(async () => ({ Component: (await import('./admin/Activity')).ActivityLog })) },
          { path: 'settings', ...page(async () => ({ Component: (await import('./admin/Settings')).Settings })) },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound />, ErrorBoundary: PageLoadError },
] }]);

createRoot(document.getElementById('root')!, reportError && {
  onCaughtError: reportError, onUncaughtError: reportError, onRecoverableError: reportError,
}).render(
  <StrictMode>
    <MotionConfig reducedMotion="user"><ToastProvider><SiteTextProvider>
      <RouterProvider router={router} onError={reportError} />
    </SiteTextProvider></ToastProvider></MotionConfig>
  </StrictMode>,
);
