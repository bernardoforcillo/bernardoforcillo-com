import type {
  ContentEntry,
  ConventionContext,
  MetadataRoute,
} from '@bernardoforcillo/vite-seo';
import { isIndexable } from '~/lib/seo/indexing';

/**
 * The static routes, listed here rather than taken from `ctx.pages`: vite-seo's
 * route-tree prerender skips every route under a pathless layout (`_default`),
 * so `ctx.pages` arrives empty for this site. tests in sitemap.test.ts pin the
 * list against src/routes.
 *
 * Last substantive change of pages that are not content entries and do not
 * list any. Written by hand on purpose: a build date would tell crawlers that
 * every page changed on every deploy, which is the signal they learn to ignore.
 * Bump a date when the page's copy really changes.
 */
const STATIC_PAGE_DATES: Readonly<Record<string, string>> = {
  '/about': '2026-12-16',
  '/attributions': '2026-11-01',
  // Both policies print "Last updated 29 November 2026".
  '/policies': '2026-11-29',
  '/policies/privacy-policy': '2026-11-29',
  '/policies/cookies-policy': '2026-11-29',
};

/** Lists whose lastmod is the newest entry under a URL prefix. */
const LIST_PAGES: Readonly<Record<string, string>> = {
  '/': '/',
  '/blog': '/blog/',
  '/blog/categories': '/blog/',
  '/notes': '/notes/',
  '/projects': '/projects/',
};

const lastChange = (entry: ContentEntry) => entry.updated ?? entry.date;

/** Newest `YYYY-MM-DD` among the entries, or undefined when none is dated. */
const newest = (entries: readonly ContentEntry[]) =>
  entries
    .map(lastChange)
    .filter((date): date is string => Boolean(date))
    .map((date) => date.slice(0, 10))
    .sort()
    .at(-1);

/** `/blog/<category>/<post>` -> `/blog/<category>`; anything else -> undefined. */
const categoryHubOf = (url: string) => {
  const match = /^\/blog\/([^/]+)\/[^/]+$/.exec(url);
  return match ? `/blog/${match[1]}` : undefined;
};

export default (ctx: ConventionContext): MetadataRoute.Sitemap => {
  const siteUrl = (ctx.siteUrl ?? 'https://bernardoforcillo.com').replace(
    /\/+$/,
    '',
  );
  // A list changes whenever an entry it shows does, thin entries included, so
  // hubs and list pages are dated from all content; only the indexable
  // entries get a <url> of their own.
  const content = ctx.content;

  const dates = new Map<string, string | undefined>();

  for (const entry of content.filter((e) => isIndexable(e.url))) {
    dates.set(entry.url, lastChange(entry)?.slice(0, 10));
  }

  // Category hubs are a param route, so the route-tree crawl never sees them;
  // they exist exactly when a post sits in the category.
  const hubs = new Map<string, ContentEntry[]>();
  for (const entry of content) {
    const hub = categoryHubOf(entry.url);
    if (hub) hubs.set(hub, [...(hubs.get(hub) ?? []), entry]);
  }
  for (const [hub, entries] of hubs) {
    dates.set(hub, newest(entries));
  }

  for (const [url, prefix] of Object.entries(LIST_PAGES)) {
    dates.set(
      url,
      newest(content.filter((entry) => entry.url.startsWith(prefix))),
    );
  }
  for (const [url, date] of Object.entries(STATIC_PAGE_DATES)) {
    dates.set(url, date);
  }

  // Anything else the route-tree prerender does find, should it start to.
  for (const page of ctx.pages) {
    if (dates.has(page.url) || !isIndexable(page.url)) continue;
    dates.set(page.url, lastChange(page)?.slice(0, 10));
  }

  return [...dates]
    .filter(([url]) => isIndexable(url))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([url, lastModified]) => ({
      url: `${siteUrl}${url === '/' ? '' : url}`,
      ...(lastModified ? { lastModified } : {}),
    }));
};
