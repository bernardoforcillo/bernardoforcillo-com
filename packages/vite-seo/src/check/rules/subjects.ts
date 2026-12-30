/** Which pages the rules judge. */
import { type Site, type SitePage, pageAt } from '../../core/site';
import { normalizePath } from '../../manifest/path';
import { ownPaths } from './resolve';

/** The pages a search engine may list: not the 404, not noindexed. */
export const indexable = (site: Site): SitePage[] =>
  site.pages.filter((page) => !page.notFound && !page.robots.noindex);

/** Whether the page declares itself a copy of another one. */
export const canonicalized = (site: Site, page: SitePage): boolean =>
  page.canonical !== undefined &&
  !page.canonical.startsWith('#') &&
  !ownPaths(site, page, page.canonical).some(
    (path) => pageAt(site, path) === page,
  );

/** Whether `path` is, or is under, one of the configured prefixes. */
export const ignored = (path: string, prefixes: string[]): boolean =>
  prefixes.some((entry) => {
    const prefix = normalizePath(entry);
    return prefix === '/' || path === prefix || path.startsWith(`${prefix}/`);
  });

/** Whether the page only sends its visitors on: a meta refresh or a copy. */
export const redirects = (site: Site, page: SitePage): boolean =>
  page.refresh !== undefined || canonicalized(site, page);
