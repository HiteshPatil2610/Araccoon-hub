import { z } from 'zod';
import type { Config } from '../config';
import type { Db } from '../db/db';
import type { UsageSnapshot } from '../../shared/usage';

const count = z.number().finite().nonnegative().nullish();
const cfSchema = z.object({ data: z.object({ viewer: z.object({
  accounts: z.array(z.object({
    workersInvocationsAdaptive: z.array(z.object({ sum: z.object({ requests: count }) })),
    hyperdriveQueriesAdaptiveGroups: z.array(z.object({ count })),
  })),
}) }), errors: z.null().optional() });
const neonSchema = z.object({ project: z.object({ compute_time_seconds: count, data_transfer_bytes: count }) });
const redisSchema = z.object({ total_monthly_requests: count, current_storage: count });
const mediaSchema = z.object({ credits: z.object({ usage: count, limit: count }) });
const query = `query Usage($id: string!, $start: Time!, $end: Time!) { viewer { accounts(filter:{accountTag:$id}) {
 workersInvocationsAdaptive(limit:1,filter:{datetime_geq:$start,datetime_lt:$end}) {sum {requests}}
 hyperdriveQueriesAdaptiveGroups(limit:1,filter:{datetime_geq:$start,datetime_lt:$end}) {count}
} } }`;

// Cache only completed numeric snapshots. Never share a DB client, a fetch promise or a response body.
const recent = new WeakMap<Config, UsageSnapshot>();
export async function readUsage(config: Config, db: Db, fetcher: typeof fetch = fetch): Promise<UsageSnapshot> {
  const now = new Date().toISOString();
  const saved = recent.get(config);
  if (saved && saved.at.slice(0, 10) === now.slice(0, 10) && Date.now() - Date.parse(saved.at) < 300_000) return saved;
  const { usage: keys, cloudinary: media, upstash } = config;
  async function read<T extends z.ZodType>(schema: T, url: string, authorization: string, payload?: object): Promise<z.output<T>> {
    const res = await fetcher(url, {
      headers: { Authorization: authorization, 'Content-Type': 'application/json' },
      method: payload ? 'POST' : 'GET', body: payload ? JSON.stringify(payload) : undefined,
      redirect: 'manual', signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) throw new Error('Usage unavailable');
    return schema.parse(await res.json());
  }
  async function redisUsage() {
    if (keys?.redisId && keys.redisBasic) {
      return read(redisSchema, 'https://api.upstash.com/v2/redis/stats/' + encodeURIComponent(keys.redisId) + '?period=1h',
        'Basic ' + keys.redisBasic);
    }
    if (!upstash) return;
    const url = new URL(upstash.url);
    if (url.protocol !== 'https:' || !url.hostname.endsWith('.upstash.io')) return;
    const info = await read(z.object({ result: z.string() }), url.origin + '/info', 'Bearer ' + upstash.token);
    // Lifetime command counts cannot be used to calculate a monthly quota.
    const bytes = /^used_memory:(\d+)\s*$/m.exec(info.result)?.[1];
    return { current_storage: bytes ? Number(bytes) : null, total_monthly_requests: null };
  }
  async function latency() {
    if (!keys?.cfId || !keys.cfToken) return null;
    const response = await fetcher('https://api.cloudflare.com/client/v4/accounts/' + encodeURIComponent(keys.cfId) + '/analytics_engine/sql', {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(4000),
      headers: { Authorization: 'Bearer ' + keys.cfToken, 'Content-Type': 'text/plain' },
      body: "SELECT quantileWeighted(0.95, double1, _sample_interval) AS p95, sum(_sample_interval) AS requests FROM araccoon_api WHERE timestamp >= NOW() - INTERVAL '1' HOUR FORMAT JSON",
    });
    if (!response.ok) return null;
    const numeric = z.union([z.number(), z.string().min(1)]).transform(Number).pipe(z.number().finite().nonnegative());
    return z.object({ data: z.array(z.object({ p95: numeric.nullable(), requests: numeric })) }).parse(await response.json()).data[0];
  }
  const [api, cf, pg, neon, redis, cloud] = await Promise.all([
    latency().catch(() => null),
    keys?.cfId && keys.cfToken ? read(cfSchema, 'https://api.cloudflare.com/client/v4/graphql', 'Bearer ' + keys.cfToken,
      { query, variables: { id: keys.cfId, start: now.slice(0, 10) + 'T00:00:00Z', end: now } })
      .then(r => r.data.viewer.accounts[0]).catch(() => null) : null,
    db.query<{ bytes: number }>('SELECT pg_database_size(current_database())::float8 AS bytes')
      .then(r => r.rows[0]?.bytes).catch(() => null),
    keys?.neonId && keys.neonToken ? read(neonSchema, 'https://console.neon.tech/api/v2/projects/' + encodeURIComponent(keys.neonId),
      'Bearer ' + keys.neonToken).then(r => r.project).catch(() => null) : null,
    redisUsage().catch(() => null),
    media ? read(mediaSchema, 'https://api.cloudinary.com/v1_1/' + encodeURIComponent(media.cloudName) + '/usage',
      'Basic ' + btoa(media.apiKey + ':' + media.apiSecret)).then(r => r.credits).catch(() => null) : null,
  ]);
  const values: UsageSnapshot = {
    at: now,
    apiP95Ms: api?.requests ? api.p95 : null,
    apiRequests: api?.requests ?? null,
    workers: cf?.workersInvocationsAdaptive[0]?.sum.requests ?? null,
    queries: cf?.hyperdriveQueriesAdaptiveGroups[0]?.count ?? null,
    databaseMB: pg != null ? pg / 1e6 : null,
    computeHours: neon?.compute_time_seconds != null ? neon.compute_time_seconds / 3600 : null,
    transferGB: neon?.data_transfer_bytes != null ? neon.data_transfer_bytes / 1e9 : null,
    redisMB: redis?.current_storage != null ? redis.current_storage / 1e6 : null,
    commands: redis?.total_monthly_requests ?? null,
    credits: cloud?.usage ?? null, creditLimit: cloud?.limit ?? null,
  };
  recent.set(config, values);
  return values;
}
