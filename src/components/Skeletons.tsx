export function GridSkeleton({ count = 8, className = '', label = 'Loading finds' }) {
  return <div className={'find-grid ' + className} role="status" aria-busy="true" aria-label={label}>
    {Array.from({ length: count }, (_, i) => (
      <div key={i} className="min-w-0 flex flex-col" aria-hidden="true">
        <div className="product-card__photo placeholder-block relative">
          <span className="absolute top-2 right-2 w-10 h-10 rounded-full bg-bg" />
        </div>
        <div className="product-card__category"><div className="placeholder-block h-3 w-1/3" /></div>
        <div className="product-card__title"><div className="placeholder-block h-[1em] w-5/6" /></div>
        <div className="product-card__spec text-sm mt-2"><div className="placeholder-block h-[.8em] w-2/3" /></div>
      </div>
    ))}
  </div>;
}

export function FindSkeleton() {
  return <div role="status" aria-busy="true" aria-label="Loading find">
    <div className="crumbs min-h-11"><div className="placeholder-block h-4 w-40" /></div>
    <div className="find-top">
      <div className="find-top__photo placeholder-block" />
      <div className="find-top__text">
        <div className="placeholder-block w-24 h-3" />
        <div className="placeholder-block w-5/6 h-14 mt-5" />
        <div className="placeholder-block w-full h-4 mt-6" />
        <div className="placeholder-block w-2/3 h-4 mt-2" />
        <div className="placeholder-block w-44 h-12 mt-10" />
      </div>
    </div>
  </div>;
}

export function RowSkeleton() {
  return <div className="panel divide-y divide-line" role="status" aria-busy="true" aria-label="Loading records">
    {Array.from({ length: 5 }, (_, i) => <div key={i} aria-hidden="true" className="flex items-center gap-4 p-4">
      <div className="placeholder-block size-14 shrink-0" />
      <div className="flex-1"><div className="placeholder-block h-4 w-3/4 max-w-xs" />
        <div className="placeholder-block h-3 w-1/2 max-w-44 mt-2" /></div>
      <div className="placeholder-block hidden sm:block w-24 h-8" />
    </div>)}
  </div>;
}
