/** Sites for the rule tests, built from HTML in memory. */
import { scanPage } from '../core/page';
import type { Site, SitePage } from '../core/site';
import { normalizePath } from '../manifest/path';

const fileOf = (path: string) => {
  if (path === '/404' || path === '/404/') return '404.html';
  const dir = path.replace(/^\/|\/$/g, '');
  return dir ? `${dir}/index.html` : 'index.html';
};

/**
 * A site of the pages given as path → HTML. `/404` is the not-found page. No
 * page is in the sitemap; `opts.files` adds to the files of the pages.
 */
export function siteFixture(
  pages: Record<string, string>,
  opts: Partial<Omit<Site, 'pages' | 'byPath'>> = {},
): Site {
  const policy = opts.trailingSlash === 'always' ? 'always' : 'never';
  const list: SitePage[] = Object.entries(pages)
    .map(([key, html]) => {
      const path = normalizePath(key, policy);
      const file = fileOf(path);
      const notFound = file === '404.html';
      return { ...scanPage(html), path, file, notFound, inSitemap: false };
    })
    .sort((a, b) => (a.path < b.path ? -1 : 1));
  return {
    dist: 'dist',
    origin: 'https://example.com',
    aliasHosts: [],
    trailingSlash: 'never',
    redirects: [],
    dynamic: [],
    fromManifest: false,
    ...opts,
    files: new Set([...(opts.files ?? []), ...list.map((page) => page.file)]),
    pages: list,
    byPath: new Map(list.map((page) => [page.path, page])),
  };
}
