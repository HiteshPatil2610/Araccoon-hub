import { execFileSync } from 'node:child_process';
import { setTimeout as pause } from 'node:timers/promises';
import { probe, release, stableDeployment } from './release';

const origin = new URL(process.env.DEPLOY_ORIGIN ?? '');
if (origin.protocol !== 'https:' || origin.href !== origin.origin + '/') throw new Error('Set DEPLOY_ORIGIN to the production HTTPS origin.');
function wrangler(...args: string[]) {
  return execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', ...args], {
    env: { ...process.env, NO_COLOR: '1', WRANGLER_SEND_METRICS: 'false' },
    encoding: 'utf8', timeout: 300_000, stdio: ['ignore', 'pipe', 'inherit'],
  });
}

await release({
  current: () => stableDeployment(JSON.parse(wrangler('deployments', 'status', '--json'))),
  publish() {
    const output = wrangler('deploy');
    process.stdout.write(output);
    const version = /Current Version ID:\s*([a-f0-9-]{36})/i.exec(output)?.[1];
    if (!version) throw new Error('Unable to identify the published version. Check deployments immediately.');
    return version;
  },
  rollback(version) {
    console.error('Release unhealthy. Rolling back to', version);
    process.stdout.write(wrangler('rollback', version, '--yes', '--message', 'Automatic rollback after failed release checks'));
  },
  healthy: version => probe(origin.origin, version),
  pause: () => pause(8000),
}, process.argv.includes('--initial'));
console.info('Release health verified.');
