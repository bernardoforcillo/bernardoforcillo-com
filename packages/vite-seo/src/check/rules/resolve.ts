/** Where the URLs a page writes lead. */
import { type Site, type SitePage, ownPath } from '../../core/site';

/**
 * The paths of the site `href` may lead to from `page`; none if it is not a URL
 * of the site. A directory index of a build without a manifest may be served
 * with or without the slash, as may any under "ignore", and a relative URL
 * differs between the two: both are given.
 */
export function ownPaths(site: Site, page: SitePage, href: string): string[] {
  const bases = [page.path];
  const eitherSlash = !site.fromManifest || site.trailingSlash === 'ignore';
  if (eitherSlash && page.path !== '/' && /\/index\.html$/.test(page.file))
    bases.push(`${page.path.replace(/\/$/, '')}/`);
  const paths = bases.flatMap((base) => ownPath(site, href, base) ?? []);
  return [...new Set(paths)];
}
