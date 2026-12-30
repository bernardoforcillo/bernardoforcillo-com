import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { checkKey, findKeys, keyFile } from './key';

it('checks the key', () => {
  for (const key of ['abcDEF-1', 'a'.repeat(128)])
    expect(() => checkKey(key)).not.toThrow();
  // The last is an environment variable that is not set.
  for (const key of [
    'a'.repeat(7),
    'a'.repeat(129),
    'abc_12345',
    '../abcdefg',
    'abcdefgh\n',
    undefined as unknown as string,
  ])
    expect(() => checkKey(key)).toThrow(
      'vite-seo: "indexnow.key" must be 8 to 128 characters of a-z, A-Z, 0-9 and "-"',
    );
});

it('finds the key file and no other text file', async () => {
  const dist = await mkdtemp(join(tmpdir(), 'vite-seo-key-'));
  try {
    const files = {
      'robots.txt': 'User-agent: *',
      'llms-full.txt': '# Site',
      'deadbeef.txt': 'something else',
      'short.txt': 'short',
      'test-key-2.txt': 'test-key-2\n',
      [keyFile('test-key-1')]: 'test-key-1',
    };
    for (const [name, body] of Object.entries(files))
      await writeFile(join(dist, name), body);
    await mkdir(join(dist, 'a-folder.txt'));
    await mkdir(join(dist, 'sub'));
    await writeFile(join(dist, 'sub/test-key-3.txt'), 'test-key-3');
    expect(await findKeys(dist)).toEqual(['test-key-1', 'test-key-2']);
  } finally {
    await rm(dist, { recursive: true, force: true });
  }
});
