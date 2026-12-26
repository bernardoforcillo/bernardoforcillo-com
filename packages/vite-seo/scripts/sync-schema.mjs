// Copies the site manifest v2 schema, byte for byte, from Amaro (the canonical
// source). Usage:
//   pnpm sync-schema <amaro checkout | schema file | http(s) URL>
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const NAME = 'site-manifest.v2.schema.json';
const source = process.argv[2];
if (!source) {
  console.error('usage: sync-schema <amaro checkout | schema file | URL>');
  process.exit(1);
}

async function read(from) {
  if (/^https?:\/\//.test(from)) {
    const response = await fetch(from);
    if (!response.ok) {
      throw new Error(`GET ${from}: HTTP ${response.status}`);
    }
    return Buffer.from(await response.arrayBuffer());
  }
  // pnpm runs scripts in the package directory: resolve from where it was typed.
  const path = resolve(process.env.INIT_CWD ?? '.', from);
  return readFileSync(
    statSync(path).isDirectory()
      ? join(path, 'addons/site/schema', NAME)
      : path,
  );
}

const bytes = await read(source);
JSON.parse(bytes.toString('utf8')); // refuse to store something that is not JSON
writeFileSync(new URL(`../schema/${NAME}`, import.meta.url), bytes);
console.log(`schema/${NAME} updated from ${source}`);
