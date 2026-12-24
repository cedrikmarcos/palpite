import { cp, mkdir, readFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = resolve(root, 'www');
const source = await readFile(resolve(root, 'index.html'), 'utf8');
// Keep assets in the canonical web source; never copy node_modules or source control.
const references = [...source.matchAll(/<(?:script|link)\b[^>]*(?:src|href)=["']([^"']+)["']/gi)]
  .map(([, path]) => path)
  .filter(path => !/^(?:[a-z]+:|\/\/|#)/i.test(path));
const files = new Set(['index.html', ...references]);
for (const reference of files) {
  if (!/^[\w.-]+(?:\/[\w.-]+)*$/.test(reference) || reference.split('/').includes('..')) {
    throw new Error('Unsafe or unsupported web asset reference: ' + reference);
  }
}
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
for (const file of files) {
  const dest = resolve(out, file);
  await mkdir(resolve(dest, '..'), { recursive: true });
  await cp(resolve(root, file), dest);
}
console.log('Bundled local assets:', [...files].join(', '));
