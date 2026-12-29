/**
 * Which pages search engines should index. One list, read by the route heads
 * (the robots meta) and by src/sitemap.ts, so a page can never be `noindex`
 * and advertised in the sitemap at the same time.
 */

/**
 * Real pages that are too thin to rank and would dilute the site: kept online
 * and crawlable (`noindex,follow`, so their links still count), but out of the
 * index and out of the sitemap. Remove a path once its page has substance.
 */
export const THIN_PAGES: ReadonlySet<string> = new Set([
  '/blog/engineering/hello-world',
  '/notes/first-note',
]);

/** Pages that are not content at all; their heads say `noindex,nofollow`. */
const NON_CONTENT_PAGES: ReadonlySet<string> = new Set(['/404', '/wp-admin']);

export const isThinPage = (path: string) => THIN_PAGES.has(path);

/** Whether a root-relative path belongs in the sitemap. */
export const isIndexable = (path: string) =>
  !path.includes('#') && !THIN_PAGES.has(path) && !NON_CONTENT_PAGES.has(path);
