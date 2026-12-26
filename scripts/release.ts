export interface Deployment { id: string; version: string }

export function stableDeployment(data: unknown): Deployment {
  const status = data as { id: string; versions: { percentage: number; version_id: string }[] };
  const only = status.versions[0];
  if (!status.id || status.versions.length !== 1 || only?.percentage !== 100 || !only.version_id) {
    throw new Error('Expected one stable deployment at 100% traffic.');
  }
  return { id: status.id, version: only.version_id };
}

export async function probe(origin: string, version: string | undefined, request = fetch) {
  try {
    const get = async (path: string) => {
      const url = new URL(path, origin);
      url.searchParams.set('_probe', crypto.randomUUID());
      const res = await request(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10_000) });
      if (res.status !== 200) throw new Error('Unhealthy response');
      return res;
    };
    const [health, products, home] = await Promise.all([get('/api/health'), get('/api/products?pageSize=1'), get('/')]);
    return (!version || [health, products, home].every(res => res.headers.get('x-worker-version') === version))
      && (await health.json() as { ok?: boolean }).ok === true
      && Array.isArray(await products.json())
      && !home.headers.get('cache-control')?.includes('no-store')
      && (await home.text()).includes('id="rh-initial"');
  } catch {
    return false;
  }
}

interface Actions {
  current(): Deployment;
  publish(): string;
  rollback(version: string): void;
  healthy(version?: string): Promise<boolean>;
  pause(): Promise<void>;
}

// Require two consecutive good samples. Allow time for edge propagation.
async function verify(actions: Actions, version?: string) {
  let streak = 0;
  for (let i = 0; i < 5; i++) {
    await actions.pause();
    streak = await actions.healthy(version) ? streak + 1 : 0;
    if (streak === 2) return true;
  }
  return false;
}

export async function release(actions: Actions, initial = false) {
  const previous = initial ? null : actions.current();
  if (previous && !await actions.healthy(previous.version)) throw new Error('Preflight failed. Check DEPLOY_ORIGIN and current version.');
  if (previous && actions.current().id !== previous.id) throw new Error('Deployment changed during preflight.');
  const version = actions.publish();
  const published = actions.current();
  if (published.version !== version) throw new Error('Another release is active. Check deployments.');
  if (await verify(actions, version)) return;
  if (!previous || previous.version === version) throw new Error('Release unhealthy. No compatible rollback target.');
  const live = actions.current();
  if (live.id !== published.id || live.version !== version) throw new Error('Deployment changed. Skipping rollback.');
  actions.rollback(previous.version);
  if (actions.current().version !== previous.version || !await verify(actions, previous.version)) {
    throw new Error('Rollback health unconfirmed. Investigate immediately.');
  }
  throw new Error('Release failed checks. Previous version restored and verified.');
}
