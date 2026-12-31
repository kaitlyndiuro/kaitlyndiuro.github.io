import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';

async function filesBelow(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? filesBelow(path) : [path];
    }),
  );
  return nested.flat();
}

test('production site artifact excludes Worker source, tests, and implementation documentation', async () => {
  const root = new URL('../dist/', import.meta.url).pathname;
  const files = (await filesBelow(root)).map((path) => relative(root, path));
  assert.ok(files.length > 0, 'run the production build before checking dist');
  assert.equal(
    files.some((path) => /(^|\/)(analytics|worker)(\/|\.|$)/i.test(path)),
    false,
  );
  assert.equal(
    files.some((path) => /(^|\/)tests?(\/|\.|$)|\.test\./i.test(path)),
    false,
  );
  assert.equal(
    files.some((path) => /\.(md|mjs|cjs)$/i.test(path)),
    false,
  );
  assert.ok(files.includes('index.html'));
});
