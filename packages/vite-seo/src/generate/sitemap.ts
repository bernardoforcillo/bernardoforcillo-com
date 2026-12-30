/** The sitemap: each page's date, and the files it is written to. */
import { ARTICLE_TYPES, PAGE_TYPES } from '../check/rich-results';
import { list, readGraph } from '../check/rules/nodes';
import type { Page } from '../core/page';
import { sitemapIndexToXml, sitemapToXml } from '../core/serialize';
import { isLastmod } from '../manifest/collect';
import { slashForms } from '../manifest/path';
import type { MetadataRoute } from '../types';

export type LastmodSources = {
  /** Page path to the date `sitemap.ts` gives it. */
  explicit: Record<string, string>;
  /** Page path to the date of its content source. */
  content: Record<string, string>;
  /** The `pageDate` of each page before completion, which may add one. */
  pages?: PageDates;
};

export type PageDates = ReadonlyMap<Page, string | undefined>;

/** When the page says it was last changed, else published. */
export function pageDate(page: Page): string | undefined {
  // Of several nodes, as in a listing, none has the date of the page.
  const only = (types: string[]) => {
    const nodes = readGraph(page).nodes.filter(
      (node) => node.primary && node.types.some((t) => types.includes(t)),
    );
    return nodes.length === 1 ? nodes[0]?.props : undefined;
  };
  const own = [only(ARTICLE_TYPES), only(PAGE_TYPES)];
  return [
    ...own.flatMap((props) => list(props?.dateModified)),
    page.og['article:modified_time'],
    ...own.flatMap((props) => list(props?.datePublished)),
    page.og['article:published_time'],
  ].find((date): date is string => typeof date === 'string' && isLastmod(date));
}

/**
 * The page's own date, never that of the build. `ignoreSlash`: the site answers
 * with and without the final slash, so `sitemap.ts` may name either.
 */
export function ownLastmod(
  path: string,
  page: Page,
  sources: LastmodSources,
  ignoreSlash: boolean,
): string | undefined {
  const dateIn = (dates: Record<string, string>, paths: string[]) =>
    paths.map((p) => dates[p]).find((date) => date !== undefined);
  return (
    dateIn(sources.explicit, ignoreSlash ? slashForms(path) : [path]) ??
    (sources.pages?.has(page) ? sources.pages.get(page) : pageDate(page)) ??
    // An adapter does not know the site's trailing slash policy.
    dateIn(sources.content, slashForms(path))
  );
}

/** The limits of the protocol: https://www.sitemaps.org/protocol.html#index */
const MAX_URLS = 50_000;
const MAX_BYTES = 52_428_800;

const size = (sitemap: MetadataRoute.Sitemap) =>
  Buffer.byteLength(sitemapToXml(sitemap));

/** `urls` in order, in as few sitemaps as the limits allow. */
function split(
  urls: MetadataRoute.Sitemap,
  maxUrls: number,
  maxBytes: number,
): MetadataRoute.Sitemap[] {
  const empty = size([]);
  // What the first entry with alternates adds to the root element.
  const namespace =
    size([{ url: '', alternates: { languages: {} } }]) - size([{ url: '' }]);
  const chunks: MetadataRoute.Sitemap[] = [];
  let chunk: MetadataRoute.Sitemap = [];
  let entries = 0;
  let alternates = false;
  for (const url of urls) {
    const has = !!url.alternates?.languages;
    const bytes = size([url]) - empty - (has ? namespace : 0);
    const total = empty + entries + bytes + (alternates || has ? namespace : 0);
    if (chunk.length && (chunk.length >= maxUrls || total > maxBytes)) {
      chunks.push(chunk);
      chunk = [];
      entries = 0;
      alternates = false;
    }
    chunk.push(url);
    entries += bytes;
    alternates ||= has;
  }
  chunks.push(chunk);
  return chunks;
}

/** The latest date of the entries, as written. */
function latest(sitemap: MetadataRoute.Sitemap): string | undefined {
  let last: string | undefined;
  for (const { lastModified } of sitemap) {
    if (lastModified === undefined) continue;
    const date =
      lastModified instanceof Date ? lastModified.toISOString() : lastModified;
    if (last === undefined || Date.parse(date) > Date.parse(last)) last = date;
  }
  return last;
}

/**
 * The sitemap as file → XML: `sitemap.xml`, or past the limits an index of that
 * name and `sitemap-1.xml`, `sitemap-2.xml`, … `siteUrl` includes the base.
 */
export function sitemapFiles(
  urls: MetadataRoute.Sitemap,
  siteUrl: string,
  limits: { maxUrls?: number; maxBytes?: number } = {},
): Map<string, string> {
  const { maxUrls = MAX_URLS, maxBytes = MAX_BYTES } = limits;
  if (urls.length <= maxUrls) {
    const xml = sitemapToXml(urls);
    if (Buffer.byteLength(xml) <= maxBytes)
      return new Map([['sitemap.xml', xml]]);
  }
  const root = new URL(siteUrl).href.replace(/\/$/, '');
  const chunks = split(urls, maxUrls, maxBytes);
  return new Map([
    [
      'sitemap.xml',
      sitemapIndexToXml(
        chunks.map((chunk, i) => ({
          url: `${root}/sitemap-${i + 1}.xml`,
          lastModified: latest(chunk),
        })),
      ),
    ],
    ...chunks.map(
      (chunk, i) => [`sitemap-${i + 1}.xml`, sitemapToXml(chunk)] as const,
    ),
  ]);
}
