import { captureException, globalHandlersIntegration, init, type ErrorEvent } from '@sentry/react';

const liveOrigin = 'https://araccoon-hub.raccoon-26-io-2oo5.workers.dev';

export function clientDsn(value: string | undefined) {
  return /^https:\/\/[a-f0-9]{32}@o4512672639549440\.ingest\.de\.sentry\.io\/4512672650428496$/.test(value ?? '') ? value : undefined;
}

// Rebuild the event from an allowlist. Even Error.message can contain owner input.
export function cleanEvent(event: ErrorEvent, environment: string): ErrorEvent | null {
  const error = event.exception?.values?.at(-1);
  if (!error) return null;
  const frames = error.stacktrace?.frames?.flatMap(frame => {
    const path = frame.filename?.split(/[?#]/)[0];
    if (!path?.startsWith(liveOrigin + '/assets/') || !/^\/assets\/[\w.-]+\.js$/.test(path.slice(liveOrigin.length))) return [];
    return [{ filename: path, lineno: frame.lineno, colno: frame.colno, in_app: true }];
  });
  return {
    type: undefined, event_id: event.event_id, timestamp: event.timestamp, platform: 'javascript', environment,
    level: 'error', exception: { values: [{
      type: /^(Type|Reference|Range|Syntax|URI|Eval)Error$/.test(error.type ?? '') ? error.type : 'Error',
      value: environment === 'verification' ? 'Raccoon Hub SDK verification' : 'Application error',
      stacktrace: { frames },
    }] },
  };
}

export function startReporting(dsn: string | undefined, environment: 'production' | 'verification' = 'production') {
  if (!dsn || !clientDsn(dsn) || location.origin !== liveOrigin) return;
  init({
    dsn, environment, sendDefaultPii: false, sendClientReports: false,
    defaultIntegrations: false, integrations: [globalHandlersIntegration()],
    transportOptions: { fetchOptions: { credentials: 'omit', referrerPolicy: 'no-referrer' } },
    beforeSend: event => cleanEvent(event, environment),
  });
  // React and Router can both observe the same render exception.
  const seen = new WeakSet<object>();
  return (error: unknown) => {
    if (!(error instanceof Error) || seen.has(error)) return;
    seen.add(error);
    captureException(error);
  };
}
