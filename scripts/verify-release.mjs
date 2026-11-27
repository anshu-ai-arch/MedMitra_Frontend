import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const root = new URL('../dist/', import.meta.url);
const files = await readdir(root, { recursive: true });
const textAssets = files.filter(name => /\.(?:html|js|css|json|map)$/i.test(name));
assert.ok(textAssets.some(name => name.endsWith('.js')), 'Production JavaScript is missing');
const forbidden = [
  /\blocalhost\b|\b127\.0\.0\.1\b|\[::1\]|medbackend-z9x7|\/predict\b/i,
  /local model preview|synthetic symptoms|get prescription|recommended medicines/i,
  /\b(?:rnd_[a-z0-9]{20,}|github_pat_[a-z0-9_]{20,}|gh[pousr]_[a-z0-9]{20,}|AKIA[A-Z0-9]{16}|BEGIN [A-Z ]*PRIVATE KEY)\b/,
];
for (const name of textAssets) {
  const content = await readFile(new URL(join(...name.split('/')), root), 'utf8');
  for (const pattern of forbidden) {
    assert.ok(!pattern.test(content), `Public artifact contains a prohibited value in ${name}`);
  }
}
console.log(`Verified ${textAssets.length} public text assets for preview text, local endpoints, and common secret patterns.`);
