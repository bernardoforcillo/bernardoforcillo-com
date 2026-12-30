/** A hash of each page's text, to tell what changed between two releases. */
import { createHash } from 'node:crypto';
import { type Site, type SitePage, pageUrl, publishedUrl } from '../core/site';

export const HASHES_FILE = 'vite-seo.hashes.json';

export type Hashes = {
  version: 1;
  /** The site URL with its base, without a final slash. */
  site: string;
  algorithm: 'sha256';
  /** By encoded URL path: `site` and a key make the URL of the page. */
  pages: Record<string, string>;
};

export function hashesJson(site: Site, pages: SitePage[]): string {
  const url = pageUrl(site, '/').replace(/\/$/, '');
  const entries = pages.map((page): [string, string] => [
    publishedUrl(site, page).slice(url.length),
    createHash('sha256').update(page.mainText).digest('hex'),
  ]);
  const hashes: Hashes = {
    version: 1,
    site: url,
    algorithm: 'sha256',
    pages: Object.fromEntries(entries.sort(([a], [b]) => (a < b ? -1 : 1))),
  };
  return `${JSON.stringify(hashes, null, 2)}\n`;
}
