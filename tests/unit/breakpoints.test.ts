import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// One set of screen sizes for the whole site, so nothing changes shape at a width of its own (context/ui-context.md).
const SIZES = [640, 768, 1024, 1280, 1800];
const allowed = new Set([...SIZES.map(w => `min-width: ${w}px`), ...SIZES.map(w => `max-width: ${w - 1}px`)]);

const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(path.join(dir, e.name)) : /\.css$/.test(e.name) ? [path.join(dir, e.name)] : []));

test('every stylesheet uses the same screen sizes', () => {
  const odd: string[] = [];
  for (const file of files('src')) {
    for (const [rule] of fs.readFileSync(file, 'utf8').matchAll(/@media[^{]+/g)) {
      for (const [width] of rule.matchAll(/(?:min|max)-width:\s*[\d.]+\w+/g)) if (!allowed.has(width.replace(/:\s*/, ': '))) odd.push(`${path.basename(file)}: ${width}`);
    }
  }
  assert.deepEqual(odd, []);
});
