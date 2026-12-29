/** Canonicals and noindex. */
import {
  type Site,
  type SitePage,
  isDynamic,
  pageAt,
  redirectSource,
} from '../../core/site';
import { hostKey } from '../../manifest/hosts';
import type { ResolvedConfig, Rule, Severity } from '../types';
import { ownPaths } from './resolve';
import { ignored, indexable, redirects } from './subjects';

const CANONICAL =
  'https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls';
const NOINDEX =
  'https://developers.google.com/search/docs/crawling-indexing/block-indexing';

/** The host of the canonical if it is not one of the site's. */
function foreignHost(site: Site, page: SitePage): string | undefined {
  if (!page.canonical) return undefined;
  const own = new URL(site.origin);
  let url: URL;
  try {
    url = new URL(page.canonical, own);
  } catch {
    return page.canonical;
  }
  const isOwn =
    url.host === own.host ||
    site.aliasHosts.map(hostKey).includes(hostKey(url.hostname));
  return isOwn ? undefined : url.host || page.canonical;
}

/** The own path of the canonical, and the page it names, if any. */
function canonicalTarget(site: Site, page: SitePage) {
  if (!page.canonical) return undefined;
  const paths = ownPaths(site, page, page.canonical);
  const path = paths.find((p) => pageAt(site, p)) ?? paths[0];
  return path === undefined ? undefined : { path, target: pageAt(site, path) };
}

/** A rule that judges each indexable page by itself. */
const perPage = (
  id: string,
  severity: Severity,
  message: (
    site: Site,
    page: SitePage,
    config: ResolvedConfig,
  ) => string | undefined,
): Rule => ({
  id,
  severity,
  docs: CANONICAL,
  check: (site, config) =>
    indexable(site).flatMap((page) => {
      const text = message(site, page, config);
      return text ? [{ page: page.path, message: text }] : [];
    }),
});

export const indexingRules: Rule[] = [
  perPage('canonical-missing', 'warning', (_, page) =>
    page.canonical ? undefined : 'the page has no canonical URL',
  ),
  perPage('canonical-foreign-host', 'warning', (site, page) => {
    const host = foreignHost(site, page);
    return host && `the canonical is on another host: ${host}`;
  }),
  perPage('canonical-not-found', 'error', (site, page, { ignore }) => {
    const found = canonicalTarget(site, page);
    if (!found || (found.target && !found.target.notFound)) return undefined;
    if (ignored(found.path, ignore)) return undefined;
    if (!found.target && isDynamic(site, found.path)) return undefined;
    const why =
      !found.target && redirectSource(site, found.path)
        ? 'redirects'
        : 'is not a page of the site';
    return `the canonical ${found.path} ${why}`;
  }),
  perPage('canonical-noindex', 'error', (site, page) => {
    const found = canonicalTarget(site, page);
    return found?.target?.robots.noindex && !found.target.notFound
      ? `the canonical ${found.path} is noindex`
      : undefined;
  }),
  {
    id: 'noindex-in-sitemap',
    severity: 'warning',
    docs: NOINDEX,
    check: (site) =>
      site.pages
        .filter((p) => !p.notFound && p.robots.noindex && p.inSitemap)
        .map((p) => ({
          page: p.path,
          message: 'the page is noindex but listed in the sitemap',
        })),
  },
  {
    id: 'home-noindex',
    severity: 'error',
    docs: NOINDEX,
    check: (site) => {
      const home = site.byPath.get('/');
      // A home that sends visitors on, as to a default locale, is no page.
      return home?.robots.noindex && !redirects(site, home)
        ? [{ page: '/', message: 'the home page is noindex' }]
        : [];
    },
  },
  {
    id: 'all-noindex',
    severity: 'error',
    docs: NOINDEX,
    check: (site) => {
      const pages = site.pages.filter((page) => !page.notFound);
      return pages.length && !indexable(site).length
        ? [{ message: 'every page is noindex' }]
        : [];
    },
  },
];
