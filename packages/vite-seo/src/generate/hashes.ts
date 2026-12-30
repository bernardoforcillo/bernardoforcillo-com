/** A hash of each page's text, to tell what changed between two releases. */
import { createHash } from 'node:crypto';
import type { SitePage } from '../core/site';

export const HASHES_FILE = 'vite-seo.hashes.json';

export function hashesJson(pages: SitePage[]): string {
  const sorted = [...pages].sort((a, b) => (a.path < b.path ? -1 : 1));
  const hashes = {
    version: 1,
    algorithm: 'sha256',
    pages: Object.fromEntries(
      sorted.map(({ path, mainText }) => [
        path,
        createHash('sha256').update(mainText).digest('hex'),
      ]),
    ),
  };
  return `${JSON.stringify(hashes, null, 2)}\n`;
}
