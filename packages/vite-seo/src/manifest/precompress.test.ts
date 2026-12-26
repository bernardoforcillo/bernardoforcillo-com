import {
  cp,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { precompress } from './precompress';

const fixture = fileURLToPath(new URL('__fixtures__/dist', import.meta.url));
let dist: string;

beforeEach(async () => {
  dist = await mkdtemp(join(tmpdir(), 'vite-seo-gz-'));
  await cp(fixture, dist, { recursive: true });
});
afterEach(() => rm(dist, { recursive: true, force: true }));

describe('precompress', () => {
  it('writes .br and .gz next to text files over 1 KiB', async () => {
    await precompress(dist);
    const source = await readFile(join(dist, 'assets/app.js'));
    const br = await readFile(join(dist, 'assets/app.js.br'));
    const gz = await readFile(join(dist, 'assets/app.js.gz'));
    expect(brotliDecompressSync(br).equals(source)).toBe(true);
    expect(gunzipSync(gz).equals(source)).toBe(true);
    expect(gz.readUInt32LE(4)).toBe(0); // mtime
  });

  it('precompress: skips small and binary files', async () => {
    await precompress(dist);
    const assets = await readdir(join(dist, 'assets'));
    expect(assets.sort()).toEqual([
      'app.js',
      'app.js.br',
      'app.js.gz',
      'logo.png',
      'small.css',
    ]);
  });

  it('keeps an existing sidecar', async () => {
    await writeFile(join(dist, 'assets/app.js.br'), 'mine');
    await precompress(dist);
    expect(await readFile(join(dist, 'assets/app.js.br'), 'utf8')).toBe('mine');
  });
});
