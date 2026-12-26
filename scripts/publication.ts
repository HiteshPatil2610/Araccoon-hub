// Standalone Node 24+ check. Inspect Git's index so unstaged edits cannot mask a staged secret.
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const sensitivePath = /(?:^|\/)(?:\.env(?:\..+)?|\.dev\.vars.*|\.npmrc|\.netrc|\.pgpass|\.secrets|secrets|\.localdb|\.wrangler|\.tmp|\.local-only|private|credentials\.json|service-account.*\.json|id_(?:rsa|ed25519|ecdsa)|\.git)(?:\/|$)|\.(?:agekey|age|pem|key|p12|pfx|jks|keystore|sqlite3?|db|dump|bak|backup|tfstate|map|sql)(?:\.(?:gz|zip|old|backup|br))?$/i;
const privateSource = /^(?:art|design\/logo|video|dist|\.agents\/skills\/raccoon-launch-video)\/|\.(?:blend\d*|psd|aep|prproj|zip)$/i;
const publicSource = /\.(?:[cm]?[jt]sx?|mdx?|jsonc|ya?ml|toml|lock|sh|ps1|py|log|patch|diff|sql|tar|tgz|7z|rar|gz|br)$/i;
const secret = [
  '-----BEGIN ([A-Z0-9]+ )*PRIVATE KEY-----',
  '(gh[pousr]_|github_pat_)[A-Za-z0-9_]{30,}',
  'AGE-SECRET-KEY-1[A-Z0-9]{50,}',
  'postgres(ql)?://[^[:space:]/:@]+:[^[:space:]/@]{8,}@[^[:space:]/]+[.]neon[.]tech',
].join('|');
const embeddedSecret = new RegExp(secret.replaceAll('[:space:]', '\\s'));
const blocked = new Set<string>();

function git(args: string[], allowNoMatch = false) {
  const result = spawnSync('git', args, { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (result.status !== 0 && !(allowNoMatch && result.status === 1)) throw new Error('Unable to inspect Git index.');
  return result.stdout.split('\0').filter(Boolean);
}

function restricted(path: string) {
  return privateSource.test(path) || (sensitivePath.test(path) && !['.env.example', '.dev.vars.example'].includes(path));
}

function inspectIndex() {
  for (const file of git(['ls-files', '--cached', '-z'])) {
    if (restricted(file) || (file.startsWith('public/') && file !== 'public/theme.js' && publicSource.test(file))) {
      blocked.add(file);
    }
  }
  // Print only filenames. A match must never put a token into the terminal or CI logs.
  for (const file of git(['grep', '--cached', '-I', '-l', '-z', '-E', '-e', secret, '--'], true)) blocked.add(file);
}

function inspectAssets(root: string, relative = '') {
  for (const entry of readdirSync(join(root, relative), { withFileTypes: true })) {
    const path = relative + entry.name;
    const file = root + '/' + path;
    if (entry.isSymbolicLink() || sensitivePath.test(path)) {
      blocked.add(file);
    } else if (entry.isDirectory()) {
      inspectAssets(root, path + '/');
    } else {
      const client = root === 'dist/client';
      const script = path === 'theme.js' || (client && /^assets\/[^/]+\.js$/.test(path));
      if (!entry.isFile() || (!script && publicSource.test(path)) || privateSource.test('public/' + path)) {
        blocked.add(file);
      } else if (/\.(?:js|css|html)$/i.test(path)) {
        const text = readFileSync(file, 'utf8');
        if (embeddedSecret.test(text) || /(?:\/\/|\/\*)[#@]\s*sourceMappingURL\s*=/.test(text)) blocked.add(file);
      }
    }
  }
}

const mode = process.argv[2];
if (mode === '--assets') {
  inspectAssets('public');
  inspectAssets('dist/client');
} else if (mode === '--index') {
  inspectIndex();
} else {
  throw new Error('Choose --index or --assets.');
}
if (blocked.size) {
  console.error('Publication blocked. Review these files locally and keep private material outside Git and public assets.');
  for (const file of blocked) console.error(JSON.stringify(file));
  process.exitCode = 1;
} else {
  console.info('Publication check passed', mode);
}
