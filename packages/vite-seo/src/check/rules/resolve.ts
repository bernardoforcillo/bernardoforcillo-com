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
  const target = href.trim();
  // A bare fragment is no link to another page, whatever <base> says.
  if (target.startsWith('#')) return [];
  const paths = bases.flatMap((base) => {
    if (!page.base || !target) return ownPath(site, target, base) ?? [];
    try {
      const at = (site.base + base).replace(/%/g, '%25');
      const root = new URL(at, site.origin);
      const url = new URL(target, new URL(page.base, root));
      return ownPath(site, url.href, base) ?? [];
    } catch {
      return [];
    }
  });
  return [...new Set(paths)];
}
