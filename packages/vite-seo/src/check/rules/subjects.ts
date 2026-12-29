/** Which pages the rules judge. */
import type { Site, SitePage } from '../../core/site';

/** The pages a search engine may list: not the 404, not noindexed. */
export const indexable = (site: Site): SitePage[] =>
  site.pages.filter((page) => !page.notFound && !page.robots.noindex);
