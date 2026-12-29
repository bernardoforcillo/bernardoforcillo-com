/** Internal links, and the pages none of them reaches. */
import {
  type Site,
  type SitePage,
  isSitePath,
  pageAt,
  redirectSource,
} from '../../core/site';
import type { Rule } from '../types';
import { ownPaths } from './resolve';
import { ignored, indexable } from './subjects';

const DOCS =
  'https://developers.google.com/search/docs/crawling-indexing/links-crawlable';

/**
 * The paths the links of `page` lead to, once each. Of the forms one link may
 * resolve to, the first the site answers is taken.
 */
function targets(site: Site, page: SitePage): string[] {
  const found = page.links.flatMap(({ href }) => {
    const paths = ownPaths(site, page, href);
    const answered = paths.find(
      (path) => isSitePath(site, path) || redirectSource(site, path),
    );
    if (answered === undefined) return paths[0] ?? [];
    // A link to the HTML file of a page is a link to the page.
    return pageAt(site, answered)?.path ?? answered;
  });
  return [...new Set(found)];
}

/** One finding for each target of an indexable page that `fails`. */
const perTarget = (
  site: Site,
  ignore: string[],
  fails: (path: string) => boolean,
  message: (path: string) => string,
) =>
  indexable(site).flatMap((page) =>
    targets(site, page)
      .filter((path) => !ignored(path, ignore) && fails(path))
      .map((path) => ({ page: page.path, message: message(path) })),
  );

export const linkRules: Rule[] = [
  {
    id: 'link-broken',
    severity: 'error',
    docs: DOCS,
    check: (site, { ignore }) =>
      perTarget(
        site,
        ignore,
        (path) =>
          // The 404 page is built, but its URL is not one the site answers.
          site.byPath.get(path)?.notFound === true ||
          (!isSitePath(site, path) && !redirectSource(site, path)),
        (path) => `broken link to ${path}`,
      ),
  },
  {
    id: 'link-redirect',
    severity: 'warning',
    docs: DOCS,
    check: (site, { ignore }) =>
      perTarget(
        site,
        ignore,
        // What the build holds answers before a redirect.
        (path) => !isSitePath(site, path) && redirectSource(site, path),
        (path) => `link to ${path}, which redirects`,
      ),
  },
  {
    id: 'page-orphan',
    severity: 'warning',
    docs: DOCS,
    check: (site) => {
      // A noindexed page's links still lead crawlers; the 404's do not.
      const linked = new Set(
        site.pages
          .filter((page) => !page.notFound)
          .flatMap((page) =>
            targets(site, page).filter((path) => path !== page.path),
          ),
      );
      return indexable(site)
        .filter((p) => p.path !== '/' && !p.inSitemap && !linked.has(p.path))
        .map((p) => ({
          page: p.path,
          message: 'no page links to this one and no sitemap lists it',
        }));
    },
  },
];
