// Disposable per-isolate protection. A cold isolate can start closed safely.
// Ignore late completions from the previous generation after a circuit trips.
export function circuitFetch(provider: string, transport: typeof fetch = fetch, now = Date.now): typeof fetch {
  let failures = 0;
  let reopenAt = 0;
  let generation = 0;
  let probing = false;
  return async (input, init) => {
    if (probing || reopenAt > now()) throw new Error('Provider cooling down');
    const probe = reopenAt !== 0;
    if (probe) probing = true;
    const started = generation;
    let failed = true;
    try {
      const response = await transport(input, init);
      failed = response.status >= 500 || response.status === 429;
      return response;
    } finally {
      if (started === generation) {
        probing = false;
        if (!failed) {
          failures = 0;
          reopenAt = 0;
          if (probe) console.info({ event: 'circuit.closed', provider });
        } else if (probe || ++failures >= 3) {
          generation++;
          reopenAt = now() + 30_000;
          console.warn({ event: 'circuit.open', provider });
        }
      }
    }
  };
}
