import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { promisify } from 'node:util';
import {
  constants,
  brotliCompress,
  brotliDecompress,
  gunzip,
  gzip,
} from 'node:zlib';

const brotli = promisify(brotliCompress);
const gz = promisify(gzip);
const unbrotli = promisify(brotliDecompress);
const ungz = promisify(gunzip);

const COMPRESSIBLE = new Set([
  '.html',
  '.css',
  '.js',
  '.json',
  '.xml',
  '.txt',
  '.svg',
  '.md',
  '.webmanifest',
]);
const MIN_BYTES = 1024;

/** Every file of a build, as sorted "/"-separated relative paths, without `.vite-seo/`. */
export async function listFiles(dist: string, under = ''): Promise<string[]> {
  const out: string[] = [];
  for (const entry of await readdir(join(dist, under), {
    withFileTypes: true,
  })) {
    const name = under ? `${under}/${entry.name}` : entry.name;
    if (name === '.vite-seo') continue;
    if (entry.isDirectory()) out.push(...(await listFiles(dist, name)));
    else out.push(name);
  }
  return out.sort();
}

const toBrotli = (source: Buffer): Promise<Buffer> =>
  brotli(source, {
    params: {
      [constants.BROTLI_PARAM_QUALITY]: 11,
      [constants.BROTLI_PARAM_SIZE_HINT]: source.length,
    },
  });
const toGzip = (source: Buffer): Promise<Buffer> => gz(source, { level: 9 });

async function compress(
  dist: string,
  name: string,
  existing: Set<string>,
): Promise<void> {
  if (!COMPRESSIBLE.has(extname(name).toLowerCase())) return;
  const file = join(dist, name);
  if ((await stat(file)).size <= MIN_BYTES) return;
  const source = await readFile(file);
  if (!existing.has(`${name}.br`))
    await writeFile(`${file}.br`, await toBrotli(source));
  if (!existing.has(`${name}.gz`))
    await writeFile(`${file}.gz`, await toGzip(source));
}

/**
 * Writes `.br` and `.gz` siblings of the text files over 1 KiB. A sidecar that
 * already exists is left alone. The gzip header carries no modification time.
 */
export async function precompress(dist: string): Promise<void> {
  const files = await listFiles(dist);
  const existing = new Set(files);
  // Brotli at quality 11 is slow and runs off the main thread: keep the
  // libuv pool (4 threads by default) busy.
  const queue = files[Symbol.iterator]();
  const worker = async () => {
    for (const name of queue) await compress(dist, name, existing);
  };
  await Promise.all(Array.from({ length: 4 }, worker));
}

/**
 * Brings the `.br` and `.gz` siblings already in the build up to date with
 * their files, for those changed since. No sibling is added.
 */
export async function refreshCompressed(dist: string): Promise<void> {
  const files = await listFiles(dist);
  const existing = new Set(files);
  for (const [ext, pack, unpack] of [
    ['.br', toBrotli, unbrotli],
    ['.gz', toGzip, ungz],
  ] as const)
    for (const name of files) {
      if (!existing.has(name + ext)) continue;
      const source = await readFile(join(dist, name));
      const sibling = join(dist, name + ext);
      const current = await unpack(await readFile(sibling)).catch(() => null);
      if (!current?.equals(source))
        await writeFile(sibling, await pack(source));
    }
}
