/** Sites for the rule tests, built from HTML in memory. */
import { scanPage } from '../core/page';
import type { Site, SitePage } from '../core/site';
import { normalizePath } from '../manifest/path';

const ORIGIN = 'https://example.com';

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
      const markdown = { url: path, siteUrl: ORIGIN };
      return {
        ...scanPage(html, { markdown }),
        path,
        file,
        notFound,
        inSitemap: false,
      };
    })
    .sort((a, b) => (a.path < b.path ? -1 : 1));
  return {
    dist: 'dist',
    origin: ORIGIN,
    base: '',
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

/** More than 200 words. */
const PROSE =
  'A prerendered page says what it is about in plain words. '.repeat(25);

export type PageParts = {
  /** Replaces `<title>`; "" leaves it out, as for the other parts. */
  title?: string;
  description?: string;
  canonical?: string;
  markdown?: string;
  /** More of `<head>`. */
  head?: string;
  h1?: string;
  body?: string;
  /** Replaces the JSON-LD graph; "" leaves the script out. */
  jsonLd?: unknown;
};

const person = {
  '@type': 'Person',
  '@id': `${ORIGIN}/#me`,
  name: 'Ada Example',
  url: `${ORIGIN}/`,
};

const website = {
  '@type': 'WebSite',
  '@id': `${ORIGIN}/#website`,
  name: 'Example',
  url: `${ORIGIN}/`,
  publisher: { '@id': `${ORIGIN}/#me` },
};

const article = (path: string) => ({
  '@type': 'BlogPosting',
  '@id': `${ORIGIN}${path}#article`,
  headline: `About ${path}`,
  image: `${ORIGIN}/cover.png`,
  datePublished: '2026-01-02',
  dateModified: '2026-02-03',
  author: { '@id': `${ORIGIN}/#me` },
  isPartOf: { '@id': `${ORIGIN}/#website` },
  mainEntityOfPage: `${ORIGIN}${path}`,
});

const breadcrumbs = (path: string) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGIN}/` },
    { '@type': 'ListItem', position: 2, name: path },
  ],
});

/** A page at `path` that no rule should report. */
export function correctPage(path: string, parts: PageParts = {}): string {
  const name = path === '/' ? 'Home' : path.slice(1);
  const {
    title = `${name} | Example`,
    description = `What the page ${name} of Example is about.`,
    canonical = `${ORIGIN}${path}`,
    markdown = path === '/' ? '/index.md' : `${path}.md`,
    head = '',
    h1 = `<h1>About ${name}</h1>`,
    body = '<p><a href="/">Home</a> <a href="/blog/post">The post</a></p>',
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [website, person, article(path), breadcrumbs(path)],
    },
  } = parts;
  const tags = [
    title && `<title>${title}</title>`,
    description && `<meta name="description" content="${description}">`,
    canonical && `<link rel="canonical" href="${canonical}">`,
    markdown &&
      `<link rel="alternate" type="text/markdown" href="${markdown}">`,
    jsonLd &&
      `<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>`,
  ].join('');
  return `<!doctype html><html lang="en"><head>${tags}${head}</head><body><header><a href="/">Example</a></header><main>${h1}<p>${PROSE}</p>${body}</main></body></html>`;
}

/**
 * A correct site: a home and a post that link each other, and a noindexed 404.
 * `pages` replaces or adds pages; `opts` is that of `siteFixture`.
 */
export function correctSite(
  pages: Record<string, string> = {},
  opts: Partial<Omit<Site, 'pages' | 'byPath'>> = {},
): Site {
  return siteFixture(
    {
      '/': correctPage('/'),
      '/blog/post': correctPage('/blog/post'),
      '/404':
        '<html><head><meta name="robots" content="noindex"></head><body><main>Not found</main></body></html>',
      ...pages,
    },
    {
      ...opts,
      files: new Set([
        'index.md',
        'blog/post.md',
        'cover.png',
        ...(opts.files ?? []),
      ]),
    },
  );
}
