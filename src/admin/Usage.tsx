import { useEffect, useState } from 'react';
import { ArrowUpRight, RefreshCw } from 'lucide-react';
import { api } from '../lib/api';
import type { UsageSnapshot } from '../../shared/usage';
import { PageHeader } from './AdminLayout';

const number = new Intl.NumberFormat('en', { maximumFractionDigits: 3 });
function Meter({ name, value, limit, unit = '' }: {
  name: string; value: number | null; limit: number; unit?: string;
}) {
  const pct = value === null || limit <= 0 ? null : value / limit * 100;
  return <div className="mt-5">
    <div className="flex flex-wrap justify-between gap-1 text-sm">
      <strong>{name}</strong>
      {pct !== null && <strong className={pct >= 80 ? 'text-danger' : ''}>
        {pct >= 100 ? 'Limit reached · ' : pct >= 80 ? 'Near limit · ' : ''}
        {pct > 0 && pct < 1 ? '<1' : Math.floor(pct)}%
      </strong>}
    </div>
    {pct !== null && <progress className="block w-full my-2 h-2 accent-current" aria-label={name}
      max={100} value={Math.min(pct, 100)} style={{ accentColor: pct >= 80 ? 'var(--danger)' : 'currentColor' }} />}
    <p className="text-sm text-muted-fg tabular-nums">
      {value === null ? 'Unavailable' : value > 0 && value < 0.001 ? '<0.001' : number.format(value)}
      {limit > 0 ? ' / ' + number.format(limit) : ''} {unit}
    </p>
  </div>;
}

function Service({ title, href, note, children }: {
  title: string; href: string; note: string; children: React.ReactNode;
}) {
  return <section className="panel p-5 min-w-0">
    <div className="flex flex-wrap justify-between gap-2 items-center">
      <h2 className="text-2xl">{title}</h2>
      <a className="inline-flex items-center underline text-sm" href={href} target="_blank" rel="noopener noreferrer"
        aria-label={'Open ' + title + ' dashboard'}>Dashboard<ArrowUpRight size={16} aria-hidden /></a>
    </div>
    <p className="text-sm text-muted-fg mt-1">{note}</p>
    {children}
  </section>;
}

export function Usage() {
  const [data, setData] = useState<UsageSnapshot>();
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    const timer = setTimeout(() => {
      api.usage().then(result => { if (active) setData(result); })
        .catch(() => { if (active) setError(true); })
        .finally(() => { if (active) setLoading(false); });
    }, 0);
    return () => { active = false; clearTimeout(timer); };
  }, [attempt]);

  return <>
    <PageHeader title="Usage" subtitle="Compare recent usage with free plan limits. Provider reports can lag."
      actions={<button className="btn min-w-36" type="button" disabled={loading} onClick={() => setAttempt(n => n + 1)}>
        <RefreshCw size={16} aria-hidden />{loading ? 'Checking…' : 'Refresh'}</button>} />
    {error && <p className="field-error mb-3" role="alert">Could not refresh usage. Try again in a minute.</p>}
    {loading && !data && <div className="grid gap-4 lg:grid-cols-2" role="status" aria-busy="true" aria-label="Loading usage">
      {Array.from({ length: 4 }, (_, i) => <div className="panel p-5" aria-hidden="true" key={i}>
        <div className="placeholder-block h-7 w-36 mb-6" />
        {[0, 1, 2].map(row => <div className="mt-7" key={row}>
          <div className="placeholder-block w-1/2 h-4 mb-3" />
          <div className="placeholder-block w-full h-2" />
        </div>)}
      </div>)}
    </div>}
    {data && <>
      <p role="status" className="text-sm mb-4">Checked {new Date(data.at).toLocaleString()} · Readings are reused for up to five minutes.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <Service title="Cloudflare" href="https://dash.cloudflare.com/" note="Account estimates since midnight UTC.">
          <Meter name="API p95 latency (last hour)" value={data.apiP95Ms} limit={0} unit="ms" />
          <Meter name="API requests (last hour)" value={data.apiRequests} limit={0} />
          <Meter name="Worker requests" value={data.workers} limit={100000} />
          <Meter name="Hyperdrive queries" value={data.queries} limit={100000} />
        </Service>
        <Service title="Upstash Redis" href="https://console.upstash.com/" note="Rate limiter database. Memory is an estimate.">
          <Meter name="Monthly commands" value={data.commands} limit={500000} />
          <Meter name="Memory" value={data.redisMB} limit={250} unit="MB" />
        </Service>
        <Service title="Neon" href="https://console.neon.tech/" note="Database size covers this database only. The storage allowance is shared across the project.">
          <Meter name="Database size" value={data.databaseMB} limit={1000} unit="MB" />
          <Meter name="Monthly compute" value={data.computeHours} limit={100} unit="CU-hours" />
          <Meter name="Monthly transfer" value={data.transferGB} limit={5} unit="GB" />
        </Service>
        <Service title="Cloudinary" href="https://console.cloudinary.com/" note="Image storage, transformations and delivery across the account.">
          <Meter name="Rolling 30 days" value={data.credits} limit={data.creditLimit ?? 25} unit="credits" />
        </Service>
      </div>
      <p className="text-sm text-muted-fg mt-4">Unavailable readings may need a server connection or a provider retry. Check the linked dashboards for full usage and billing details.</p>
      <p className="text-sm text-muted-fg mt-2">Turnstile challenges have no free plan volume cap. GitHub builds run separately from visitor traffic.</p>
    </>}
  </>;
}
