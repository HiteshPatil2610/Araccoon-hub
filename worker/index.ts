export { PasswordCoordinator } from './PasswordCoordinator';
import { tracing } from 'cloudflare:workers';
import { storefrontPreview } from './preview';
import { redisCatalog } from './lib/redisCatalog';
import { publicCompression } from './lib/publicCompression';
import { buildApp } from './server';
import { loadConfig, type Config, type RawEnv } from './config';
import { createRequestDb } from './db/db';
import { memoryLimiter, upstashLimiter } from './lib/ratelimit';
import { turnstileVerifier } from './lib/turnstile';
import { cloudinaryStore } from './lib/cloudinary';
import { runMaintenance } from './maintenance';
import { enqueueListings, processJob, type Publish } from './lib/jobs';
import { circuitFetch } from './lib/circuit';

// Config and the app are built once per isolate and reused across requests;
// only the database connection is per request (Hyperdrive pools for us).
type Runtime = {
  app: ReturnType<typeof buildApp>;
  config: Config;
  publish: Publish;
  images: ReturnType<typeof cloudinaryStore>;
  listings: typeof fetch;
};
const runtimes = new WeakMap<Env, Runtime>();

function getApp(env: Env) {
  let cached = runtimes.get(env);
  if (!cached) {
    const config = loadConfig(env as unknown as RawEnv);
    const images = cloudinaryStore(config.cloudinary, circuitFetch('cloudinary'));
    const publish: Publish = async jobs => { await env.JOBS.sendBatch(jobs.map(body => ({ body }))); };
    const app = buildApp({
      publish,
      config,
      telemetry: {
        version: env.RELEASE?.id,
        span: (name, run) => tracing.enterSpan(name, span => run(span)),
        record: point => env.API_LATENCY?.writeDataPoint(point),
        log: fields => console.info(fields),
      },
      // RPC stubs are scoped to a request and must not be cached with the app.
      passwordWork: () => env.PASSWORD_COORDINATOR.getByName('staff-v1'),
      limiter: config.upstash ? upstashLimiter(config.upstash.url, config.upstash.token, circuitFetch('limits')) : memoryLimiter(),
      human: turnstileVerifier(config.turnstile.secretKey, circuitFetch('turnstile')),
      images,
      assets: { fetch: (request: Request) => env.ASSETS.fetch(request) },
      // Rendered pages are cached at the edge in production only, so dev always shows fresh output.
      catalogRedis: config.environment === 'production' && config.upstash ? redisCatalog(config.upstash, circuitFetch('catalog')) : undefined,
      pageCache: config.environment === 'production' ? caches.default : undefined,
      openDb: () => createRequestDb(env.HYPERDRIVE.connectionString),
    });
    cached = { app, config, images, publish, listings: circuitFetch('listings') };
    runtimes.set(env, cached);
  }
  return cached;
}

export default {
  async fetch(request, env, ctx) {
    if (String(env.ENVIRONMENT) === 'preview') return storefrontPreview(request, env.ASSETS);
    const response = await getApp(env).app.fetch(request, env, ctx);
    return publicCompression(request, response);
  },

  async queue(batch, env) {
    if (String(env.ENVIRONMENT) === 'preview') throw new Error('Preview cannot consume production jobs');
    const { images, listings } = getApp(env);
    for (const message of batch.messages) {
      const db = createRequestDb(env.HYPERDRIVE.connectionString);
      try {
        await processJob(db, images, listings, message.body, message.attempts < 4);
        message.ack();
      } catch {
        console.error({ event: 'job.failed', id: message.id, attempt: message.attempts });
        message.retry({ delaySeconds: Math.min(300, 30 * 2 ** (message.attempts - 1)) });
      } finally {
        await db.close();
      }
    }
  },

  async scheduled(_controller, env, ctx) {
    if (String(env.ENVIRONMENT) === 'preview') return;
    const { config, publish } = getApp(env);
    const db = createRequestDb(env.HYPERDRIVE.connectionString);
    ctx.waitUntil((async () => {
      try {
        const result = await runMaintenance(db, config.clickRetentionDays);
        console.info({ event: 'maintenance', result });
        // Separate from the cleanup above so a slow or failing Amazon never stops it.
        try {
          console.info({ event: 'listing-check', queued: await enqueueListings(db, publish) });
        } catch {
          console.error({ event: 'listing-check.failed' });
        }
      } finally {
        await db.close();
      }
    })());
  },
} satisfies ExportedHandler<Env>;
