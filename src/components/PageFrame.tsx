import { useLayoutEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation, useNavigation } from 'react-router';
import { FindSkeleton, GridSkeleton, RowSkeleton } from './Skeletons';
import './pageFrame.css';

export function PageFrame() {
  const { pathname } = useLocation();
  const navigation = useNavigation();
  const previous = useRef(pathname);
  const changing = navigation.location && navigation.location.pathname !== pathname;

  useLayoutEffect(() => {
    const from = previous.current;
    previous.current = pathname;
    // Search filters, the hero entrance and list flaps have their own motion.
    if (from === pathname || pathname === '/' || [from, pathname].some(p => p.startsWith('/stash'))
      || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animation = document.querySelector('main')?.animate?.(
      [{ opacity: 0.35 }, { opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.2,.7,.2,1)' },
    );
    return () => animation?.cancel();
  }, [pathname]);

  return <>
    {changing && <div className="navigation-progress" role="status"><span className="sr-only">Loading page</span></div>}
    <Outlet />
    <ScrollRestoration />
  </>;
}

export function PageSkeleton() {
  const { pathname } = useLocation();
  const admin = pathname.startsWith('/admin');
  return (
    <main className="page-skeleton">
      <div className="page-skeleton__header" aria-hidden="true">
        <span className="placeholder-block w-32 h-7" />
        <span className="placeholder-block w-10 h-10 rounded-full" />
      </div>
      {pathname.startsWith('/find/') ? <FindSkeleton /> : <>
        <div className="placeholder-block w-2/3 max-w-lg h-14 mb-5" />
        <div className="placeholder-block w-full max-w-xl h-4 mb-10" />
        {admin ? <RowSkeleton /> : <GridSkeleton />}
      </>}
    </main>
  );
}
