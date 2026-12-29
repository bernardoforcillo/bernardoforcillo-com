/** Which pages the rules judge. */
import type { Site, SitePage } from '../../core/site';
import { ownPaths } from './resolve';

/** The pages a search engine may list: not the 404, not noindexed. */
export const indexable = (site: Site): SitePage[] =>
  site.pages.filter((page) => !page.notFound && !page.robots.noindex);

/** Whether the page declares itself a copy of another one. */
export const canonicalized = (site: Site, page: SitePage): boolean =>
  page.canonical !== undefined &&
  !page.canonical.startsWith('#') &&
  !ownPaths(site, page, page.canonical).includes(page.path);
