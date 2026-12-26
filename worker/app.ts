import { serveApi, type Telemetry } from './lib/reliability';
import { Hono, type Context, type MiddlewareHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { ZodError, type ZodType } from 'zod';
import type { Config } from './config';
import type { Db } from './db/db';
import type { RateLimiter } from './lib/ratelimit';
import type { HumanCheck } from './lib/turnstile';
import type { ImageStore } from './lib/cloudinary';
import type { OwnerSession } from './auth/sessions';
import { clientIp } from './lib/request';
import type { ProductImportProvider } from './lib/productImport/contracts';
import { PAGE_HEADERS } from './lib/pageHeaders';

export interface AppDeps {
  telemetry?: Telemetry;
  apiTimeoutMs?: number;
  config: Config;
  passwords: ReturnType<typeof import('./lib/password').passwordService>;
  limiter: RateLimiter;
  human: HumanCheck;
  images: ImageStore;
  productImporter?: ProductImportProvider;
  publish?: import('./lib/jobs').Publish;
  /** The built static site (Cloudflare's ASSETS binding); pages read index.html from it. */
  assets?: { fetch(request: Request): Promise<Response> };
  /** Edge cache for rendered pages (caches.default in production; absent in dev and tests). */
  catalogRedis?: ReturnType<typeof import('./lib/redisCatalog').redisCatalog>;
  pageCache?: Pick<Cache, 'match' | 'put'>;
  /** Opens the database for one request; close() runs after the response. */
  openDb: () => Db & { close?: () => Promise<void> };
}

export type AppEnv = {
  Variables: {
    deps: AppDeps;
    db: Db;
    correlationId: string;
    deadline: AbortSignal;
    session: OwnerSession | null;
  };
};

export type Ctx = Context<AppEnv>;

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>, public headers?: Record<string, string>) {
    super(message);
  }
}

export function fail(status: number, message: string, fields?: Record<string, string>): never {
  throw new ApiError(status, message, fields);
}

/** Parse and validate a JSON body with a zod schema (400 with field messages on failure). */
export async function body<T>(c: Ctx, schema: ZodType<T>): Promise<T> {
  if (/^\/api\/(admin|auth)\//.test(c.req.path) && c.req.header('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') {
    fail(415, 'Expected application/json.');
  }
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    fail(400, 'Request body must be valid JSON.');
  }
  return schema.parse(raw);
}

/** Rate-limit by an explicit key. Sensitive routes fail closed if the store is down. */
export async function limit(c: Ctx, name: string, key: string, max: number, windowSeconds: number, failOpen = false): Promise<void> {
  const { limiter } = c.get('deps');
  let result;
  try {
    result = await limiter.hit(`${name}:${key}`, max, windowSeconds);
  } catch {
    console.error({ event: 'rate_limiter_error', correlationId: c.get('correlationId') });
    if (failOpen) return;
    throw new ApiError(503, 'Service temporarily unavailable. Please try again shortly.');
  }
  if (!result.ok) {
    throw new ApiError(429, 'Too many requests. Please slow down.', undefined, { 'Retry-After': String(result.retryAfter) });
  }
}

export const ipKey = (c: Ctx) => clientIp(c.req.raw) ?? 'local';

const MAX_JSON_BYTES = 100 * 1024;

export function createApp(deps: AppDeps): Hono<AppEnv> {
  const app = new Hono<AppEnv>();

  app.use('*', async (c, next) => {
    const correlationId = crypto.randomUUID();
    c.set('correlationId', correlationId);
    c.set('deps', deps);
    c.set('session', null);
    const db = deps.openDb();
    c.set('db', db);
    try {
      if (c.req.path.startsWith('/api/')) await serveApi(c, next);
      else await next();
    } finally {
      if (deps.telemetry?.version) c.header('X-Worker-Version', deps.telemetry.version);
      c.header('X-Correlation-ID', correlationId);
      c.header('X-Content-Type-Options', 'nosniff');
      c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
      c.header('X-Frame-Options', 'DENY');
      if (c.res.headers.get('content-type')?.startsWith('text/html')) {
        // Rendered pages run the React app, so they get the site's page policy, not the API's.
        // Local dev skips the CSP, like Vite's own pages: its hot-reload preamble is an inline script.
        for (const [k, v] of Object.entries(PAGE_HEADERS)) {
          if (k !== 'Content-Security-Policy' || deps.config.environment !== 'development') c.header(k, v);
        }
      } else {
        c.header('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
      }
      if (deps.config.environment === 'production') c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
      if (/^\/api\/(admin|auth)(\/|$)/.test(c.req.path)) c.header('Cache-Control', 'no-store');
      if (db.close) {
        const closing = db.close();
        try {
          c.executionCtx.waitUntil(closing);
        } catch {
          await closing; // no execution context (Node tests)
        }
      }
    }
  });

  // Measure actual bytes, including chunked bodies and dishonest length headers.
  app.use('/api/*', async (c, next) => {
    if (/^\/api\/(admin|auth)(\/|$)/.test(c.req.path)) {
      c.header('Cross-Origin-Resource-Policy', 'same-origin');
      const site = c.req.header('sec-fetch-site');
      if (site === 'cross-site' || site === 'same-site') fail(403, 'Cross-origin request rejected.');
    }
    // Bound unauthenticated scans and malformed traffic before body parsing or session SQL.
    if (c.req.path.startsWith('/api/admin/')) await limit(c, 'admin-ip', ipKey(c), 240, 60);
    if (c.req.path.startsWith('/api/auth/') && c.req.method === 'POST') await limit(c, 'auth-ip', ipKey(c), 60, 60);
    // Only this binary endpoint reads its own bounded stream, after authentication.
    if (c.req.method === 'POST' && c.req.path === '/api/admin/products/images/upload') return next();
    const max = c.req.path.startsWith('/api/webhooks/') ? 64 * 1024 : MAX_JSON_BYTES;
    const len = Number(c.req.header('content-length') ?? '0');
    if (len > max) fail(413, 'Request body is too large.');
    if (c.req.raw.body) {
      const deadline = c.get('deadline');
      deadline.throwIfAborted();
      const reader = c.req.raw.body.getReader();
      const cancel = () => { void reader.cancel().catch(() => {}); };
      deadline.addEventListener('abort', cancel, { once: true });
      const chunks: Uint8Array[] = [];
      let size = 0;
      try {
        for (;;) {
          const { done, value } = await reader.read();
          deadline.throwIfAborted();
          if (done) break;
          size += value.byteLength;
          if (size > max) {
            void reader.cancel().catch(() => {});
            fail(413, 'Request body is too large.');
          }
          chunks.push(value);
        }
      } finally {
        deadline.removeEventListener('abort', cancel);
        reader.releaseLock();
      }
      const bytes = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
      c.req.raw = new Request(c.req.raw, { body: bytes });
    }
    await next();
  });

  // Private responses must never be cached by browsers or the CDN.
  app.use('/api/admin/*', noStore);
  app.use('/api/auth/*', noStore);

  // CSRF: cookie-authenticated state changes must come from our own origin.
  // (SameSite=Strict cookies already block most cross-site sends; this is the
  // second, explicit layer.)
  app.use('/api/*', async (c, next) => {
    const m = c.req.method;
    if (m !== 'GET' && m !== 'HEAD' && m !== 'OPTIONS' && !c.req.path.startsWith('/api/webhooks/')) {
      const origin = c.req.header('origin');
      const expected = new URL(deps.config.passkey.origin).origin;
      if (origin !== expected) fail(403, 'Cross-origin request rejected.');
    }
    await next();
  });

  app.onError((err, c) => {
    if (c.get('deadline')?.aborted) return c.res;
    const correlationId = c.get('correlationId');
    if (err instanceof ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of err.issues) {
        const key = issue.path.join('.') || '_';
        fields[key] ??= issue.code === 'unrecognized_keys' ? `Unknown field(s): ${(issue as { keys?: string[] }).keys?.join(', ')}` : issue.message;
      }
      return c.json({ error: 'Please check the highlighted fields.', fields, correlationId }, 400);
    }
    if (err instanceof ApiError) {
      for (const [k, v] of Object.entries(err.headers ?? {})) c.header(k, v);
      return c.json({ error: err.message, fields: err.fields, correlationId }, err.status as 400);
    }
    if (err instanceof HTTPException) {
      return c.json({ error: err.message || 'Request failed.', correlationId }, err.status);
    }
    console.error({ event: 'unhandled_error', correlationId: c.get('correlationId') });
    return c.json({ error: 'An unexpected error occurred.', correlationId }, 500);
  });

  app.notFound((c) => c.json({ error: 'Not found.', correlationId: c.get('correlationId') }, 404));

  return app;
}

const noStore: MiddlewareHandler<AppEnv> = async (c, next) => {
  await next();
  c.header('Cache-Control', 'no-store');
};
