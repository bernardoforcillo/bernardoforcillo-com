/** The IndexNow key, and the file that proves the site is ours. */
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const KEY = /^[a-zA-Z0-9-]{8,128}$/;

export function checkKey(key: string): void {
  // The type first: `undefined` of an unset variable would match as text.
  if (typeof key !== 'string' || !KEY.test(key))
    throw new Error(
      'vite-seo: "indexnow.key" must be 8 to 128 characters of a-z, A-Z, 0-9 and "-"',
    );
}

export const keyFile = (key: string) => `${key}.txt`;

/** The keys whose files are at the root of the build, sorted. */
export async function findKeys(dist: string): Promise<string[]> {
  const keys: string[] = [];
  for (const entry of await readdir(dist, { withFileTypes: true })) {
    const key = /^(.*)\.txt$/.exec(entry.name)?.[1];
    if (key === undefined || !KEY.test(key) || entry.isDirectory()) continue;
    if ((await readFile(join(dist, entry.name), 'utf8')).trim() === key)
      keys.push(key);
  }
  return keys.sort();
}
