import { matchedRoutes } from 'hono/route';
import type { Ctx } from '../app';
import type { Db } from '../db/db';

interface Span {
  spanContext(): { traceId: string };
  setAttribute(key: string, value: string | number): unknown;
}
export interface Telemetry {
  version?: string;
  span?<T>(name: string, run: (span?: Span) => T): T;
  record(point: { indexes: string[]; blobs: string[]; doubles: number[] }): void;
  log(fields: Record<string, unknown>): void;
}

function deadline(path: string) {
  switch (path) {
    case '/api/admin/products/images/upload': return 55_000;
    case '/api/admin/analytics/export': return 25_000;
    default: return 12_000;
  }
}

export async function serveApi(c: Ctx, next: () => Promise<void>) {
  const deps = c.get('deps');
  const telemetry = deps.telemetry;
  const started = Date.now();
  const controller = new AbortController();
  const signal = controller.signal;
  c.set('deadline', signal);
  const span = telemetry?.span ?? (<T>(_name: string, run: (s?: Span) => T) => run());
  function guard(db: Db): Db {
    return {
      query<T>(sql: string, params?: unknown[]) {
        signal.throwIfAborted();
        return span('db.query', async () => {
          const result = await db.query<T>(sql, params);
          signal.throwIfAborted();
          return result;
        });
      },
      tx<T>(fn: (tx: Db) => Promise<T>) {
        signal.throwIfAborted();
        return span('db.transaction', () => db.tx(async tx => {
          signal.throwIfAborted();
          const result = await fn(guard(tx));
          signal.throwIfAborted();
          return result;
        }));
      },
    };
  }
  c.set('db', guard(c.get('db')));
  c.set('deps', { ...deps, openDb() {
    signal.throwIfAborted();
    const db = deps.openDb();
    return { ...guard(db), close: db.close?.bind(db) };
  } });
  await span('api.request', async active => {
    const correlationId = c.get('correlationId');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<void>(resolve => {
      timer = setTimeout(() => {
        c.res = c.json({ error: 'Request timed out.', correlationId }, 504);
        c.header('Cache-Control', 'no-store');
        resolve();
        controller.abort();
      }, deps.apiTimeoutMs ?? deadline(c.req.path));
    });
    try {
      await Promise.race([next(), timeout]);
    } finally {
      clearTimeout(timer);
      const route = matchedRoutes(c).at(-1)?.path ?? 'unmatched';
      const method = ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'].includes(c.req.method) ? c.req.method : 'OTHER';
      const status = c.res.status;
      const durationMs = Math.max(0, Date.now() - started);
      const version = telemetry?.version ?? 'local';
      active?.setAttribute('http.route', route);
      active?.setAttribute('http.response.status_code', status);
      active?.setAttribute('request.id', correlationId);
      try {
        telemetry?.log({ event: 'api.request', correlationId, traceId: active?.spanContext().traceId,
          method, route, status, durationMs, version, timedOut: signal.aborted });
        telemetry?.record({ indexes: [route], blobs: [route, method, version], doubles: [durationMs, status] });
      } catch {
        console.error({ event: 'telemetry.failed', correlationId });
      }
    }
  });
}
