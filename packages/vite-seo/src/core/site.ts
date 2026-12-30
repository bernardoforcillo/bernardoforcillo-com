/** A built site as the checks see it: its pages, files and routing. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { decode, hostKey, notFoundFile } from '../manifest/hosts';
import {
  type TrailingSlash,
  matchPattern,
  normalizePath,
  normalizePattern,
  underBase,
} from '../manifest/path';
import { listFiles } from '../manifest/precompress';
import type { SiteManifest, SiteRedirect } from '../manifest/types';
import { type Page, scanPage } from './page';
import { mapParallel } from './parallel';
import { type Robots, parseRobots } from './robots';

export type SitePage = Page & {
  path: string;
  file: string;
  notFound: boolean;
  inSitemap: boolean;
  /** The path of the route's markdown alternate in the manifest. */
  markdown?: string;
};

export type Site = {
  dist: string;
  origin: string;
  /**
   * The path the site is deployed under, as "/repo"; "" at the root. Every
   * other path here is relative to it.
   */
  base: string;
  aliasHosts: string[];
  trailingSlash: TrailingSlash;
  /** Sorted by path. */
  pages: SitePage[];
  byPath: Map<string, SitePage>;
  /** Every file in dist, posix, relative. */
  files: Set<string>;
  redirects: { from: string; to: string }[];
  /** The path patterns of the manifest's dynamic routes. */
  dynamic: string[];
  /** The parsed robots.txt, if there is one. */
  robots?: Robots;
  /** A page built as "about.html" has the URL "/about.html", not "/about". */
  htmlUrls?: boolean;
  fromManifest: boolean;
};

/**
 * Whether an HTML file is a page. Minified pages may drop html, head and body,
 * so any document tag counts; verification files have none.
 */
const isDocument = (html: string) =>
  /<!doctype|<(html|head|body|title|meta)[\s/>]/i.test(html);

/** A page before it is read. */
type Entry = {
  path: string;
  file: string;
  notFound: boolean;
  markdown?: string;
};

const MANIFEST_FILE = 'site-manifest.json';

/**
 * The policy of page keys. Under "ignore" the server answers with and without
 * the slash, so both are the one key without it.
 */
export const keyPolicy = (policy: TrailingSlash): TrailingSlash =>
  policy === 'ignore' ? 'never' : policy;

function originOf(value: string): string {
  try {
    const url = new URL(value);
    if (url.protocol === 'http:' || url.protocol === 'https:')
      return url.origin;
  } catch {
    // Reported below.
  }
  throw new Error(`vite-seo: invalid origin "${value}"`);
}

/** The path part of the site URL, without a final slash. */
const basePath = (value: string) =>
  decode(new URL(value).pathname).replace(/\/+$/, '');

/**
 * The normalized path `href` leads to from the page at `base`, or undefined if
 * it is not an http(s) URL of this site. A bare fragment is no link to a page.
 */
export function ownPath(
  site: Site,
  href: string,
  base: string,
): string | undefined {
  const target = href.trim();
  if (!target || target.startsWith('#')) return undefined;
  const own = new URL(site.origin);
  const from = new URL(own);
  // `base` is decoded: a "%" in it is a character, not an escape.
  from.pathname = (site.base + base).replace(/%/g, '%25');
  let url: URL;
  try {
    url = new URL(target, from);
  } catch {
    return undefined;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return undefined;
  if (
    url.host !== own.host &&
    !site.aliasHosts.map(hostKey).includes(hostKey(url.hostname))
  )
    return undefined;
  const path = underBase(decode(url.pathname), site.base);
  return path === undefined
    ? undefined
    : normalizePath(path, keyPolicy(site.trailingSlash));
}

/** Whether the file is the index of its directory, and so its page's route. */
export const isIndexFile = (file: string) => /(^|\/)index\.html$/.test(file);

/** The absolute URL of a page key or file path of the site, encoded. */
export function pageUrl(site: Site, path: string): string {
  const page = site.htmlUrls ? site.byPath.get(path) : undefined;
  const own = page && !isIndexFile(page.file) ? `/${page.file}` : path;
  return (
    site.origin +
    encodeURI(site.base + own)
      .replace(/\?/g, '%3F')
      .replace(/#/g, '%23')
  );
}

/**
 * The URL a page is published under. Without a manifest, whose policy decides
 * the final slash, it has the one of the page's own canonical.
 */
export function publishedUrl(site: Site, page: SitePage): string {
  const url = pageUrl(site, page.path);
  const { canonical } = page;
  if (site.fromManifest || canonical === undefined || url.endsWith('/'))
    return url;
  return ownPath(site, canonical, page.path) === page.path &&
    new URL(canonical.trim(), url).pathname.endsWith('/')
    ? `${url}/`
    : url;
}

/**
 * Whether the site answers `path`: a page, a file of the build (also as
 * `path/index.html` or `path.html`) or a dynamic route.
 */
export function isSitePath(site: Site, path: string): boolean {
  const trim = (p: string) => p.replace(/(?!^)\/$/, '');
  if (site.byPath.has(path)) return true;
  const target = trim(decode(path));
  const file = target.slice(1);
  const forms = file
    ? [file, `${file}/index.html`, `${file}.html`]
    : ['index.html'];
  return (
    site.byPath.has(target) ||
    forms.some((form) => site.files.has(form)) ||
    isDynamic(site, target)
  );
}

/** Whether a dynamic route of the manifest answers `path`. */
export function isDynamic(site: Site, path: string): boolean {
  const trim = (p: string) => p.replace(/(?!^)\/$/, '');
  const target = trim(path);
  return site.dynamic.some((p) => matchPattern(trim(p), target) !== undefined);
}

const pagesByFile = new WeakMap<Site, Map<string, SitePage>>();

/**
 * The page `path` names: by its key, or by the HTML file it is served from,
 * as "/guide/intro.html" for the page "/guide/intro".
 */
export function pageAt(site: Site, path: string): SitePage | undefined {
  const page = site.byPath.get(path);
  if (page || !/\.html\/?$/.test(path)) return page;
  let byFile = pagesByFile.get(site);
  if (!byFile) {
    byFile = new Map(site.pages.map((p) => [p.file, p]));
    pagesByFile.set(site, byFile);
  }
  return byFile.get(path.replace(/^\/|\/$/g, ''));
}

/**
 * Whether the site names its "about.html" files so. Most hosts also serve them
 * as "/about", which is taken unless the links and canonicals of the site have
 * only the other form.
 */
function namesHtml(site: Site): boolean {
  if (site.pages.every((page) => page.notFound || isIndexFile(page.file)))
    return false;
  let found = false;
  for (const page of site.pages)
    for (const href of [page.canonical, ...page.links.map((a) => a.href)]) {
      const path = href && ownPath(site, href, page.path);
      const target = path ? pageAt(site, path) : undefined;
      if (!path || !target || target.notFound || isIndexFile(target.file))
        continue;
      if (target.path === path) return false;
      found = true;
    }
  return found;
}

/** Whether a redirect of the manifest answers `path`. */
export function redirectSource(site: Site, path: string): boolean {
  const policy = keyPolicy(site.trailingSlash);
  const target = normalizePath(path, policy);
  return site.redirects.some(
    ({ from }) =>
      matchPattern(normalizePattern(from, policy), target) !== undefined,
  );
}

const pathOfFile = (file: string, policy: TrailingSlash) =>
  normalizePath(`/${file.replace(/(^|\/)index\.html$|\.html$/, '')}`, policy);

function htmlEntries(
  files: Set<string>,
  notFound: string | undefined,
  policy: TrailingSlash,
): Entry[] {
  // Of the files that answer one path, the first wins: the not-found page,
  // then the directory index.
  const rank = (file: string) =>
    file === notFound ? 0 : isIndexFile(file) ? 1 : 2;
  return [...files]
    .filter((file) => file.endsWith('.html'))
    .sort((a, b) => rank(a) - rank(b))
    .map((file) => ({
      path: pathOfFile(file, policy),
      file,
      notFound: file === notFound,
    }));
}

function manifestEntries(
  manifest: SiteManifest,
  files: Set<string>,
  policy: TrailingSlash,
): Entry[] {
  const inBuild = (file: string) => {
    if (files.has(file)) return file;
    throw new Error(
      `vite-seo: ${MANIFEST_FILE} names "${file}", which is not in the build`,
    );
  };
  const notFound =
    manifest.notFound === undefined ? undefined : inBuild(manifest.notFound);
  const entries: Entry[] = manifest.routes
    .filter((route) => route.kind === 'static' && route.file !== notFound)
    .map((route) => {
      const markdown = route.alternates?.find(
        (alt) => alt.type.toLowerCase() === 'text/markdown',
      )?.path;
      return {
        path: normalizePath(route.path, policy),
        file: inBuild(route.file),
        notFound: false,
        ...(markdown !== undefined && { markdown }),
      };
    });
  if (notFound !== undefined)
    entries.unshift({
      path: pathOfFile(notFound, policy),
      file: notFound,
      notFound: true,
    });
  return entries;
}

async function readManifest(dist: string): Promise<SiteManifest> {
  const text = await readFile(join(dist, MANIFEST_FILE), 'utf8');
  let manifest: SiteManifest | null;
  try {
    manifest = JSON.parse(text) as SiteManifest | null;
  } catch (err) {
    throw new Error(`vite-seo: ${MANIFEST_FILE} is not valid JSON`, {
      cause: err,
    });
  }
  if (!Array.isArray(manifest?.routes))
    throw new Error(
      `vite-seo: ${dist}/${MANIFEST_FILE} is not a site manifest (no routes)`,
    );
  return manifest;
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

/** The absolute URLs of the `<loc>` elements. */
function sitemapLocs(xml: string): URL[] {
  const urls: URL[] = [];
  const locs = xml
    .replace(/<!--[\s\S]*?-->/g, '')
    .matchAll(/<loc>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/loc>/g);
  for (const [, loc = ''] of locs) {
    const text = loc.replace(
      /&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,
      (whole, name: string) => {
        if (name[0] !== '#') return ENTITIES[name.toLowerCase()] ?? whole;
        // "#x41" and "#65": Number reads "0x41" and "65".
        const code = Number(name.slice(1).replace(/^x/i, '0x'));
        return code <= 0x10ffff ? String.fromCodePoint(code) : whole;
      },
    );
    try {
      urls.push(new URL(text.trim()));
    } catch {
      // A relative or broken <loc> names no page.
    }
  }
  return urls;
}

const isIndex = (xml: string) =>
  /<sitemapindex[\s>]/.test(xml.replace(/<!--[\s\S]*?-->/g, ''));

/** The files of the build that `urls` name. */
const buildFiles = (site: Site, urls: string[]) =>
  urls
    .map((url) => ownPath(site, url, '/')?.slice(1))
    .filter((file): file is string => !!file && site.files.has(file));

/**
 * What the sitemaps list, as origin plus decoded path: sitemap.xml,
 * sitemap-index.xml and those robots.txt names. A sitemap index is followed
 * one level, into those of its sitemaps that are files of the build.
 */
async function listedUrls(
  site: Site,
  read: (file: string) => Promise<string>,
): Promise<Set<string>> {
  const roots = new Set([
    ...['sitemap.xml', 'sitemap-index.xml'].filter((f) => site.files.has(f)),
    ...buildFiles(site, site.robots?.sitemaps ?? []),
  ]);
  const locs: URL[] = [];
  for (const root of roots) {
    const xml = await read(root);
    if (!isIndex(xml)) {
      locs.push(...sitemapLocs(xml));
      continue;
    }
    const children = buildFiles(
      site,
      sitemapLocs(xml).map((loc) => loc.href),
    ).filter((file) => !roots.has(file));
    const sitemaps = await Promise.all(children.map(read));
    locs.push(
      ...sitemaps.filter((child) => !isIndex(child)).flatMap(sitemapLocs),
    );
  }
  return new Set(
    locs.flatMap((url) => {
      const path = underBase(decode(url.pathname), site.base);
      return path === undefined ? [] : [url.origin + normalizePath(path)];
    }),
  );
}

/** How the site is built. Without effect when the build has a manifest. */
type BuildOptions = {
  trailingSlash?: TrailingSlash;
  aliasHosts?: string[];
  redirects?: SiteRedirect[];
  /** The 404 file, when not `404.html` or `404/index.html`. */
  notFound?: string;
};

export async function loadSite(
  dist: string,
  opts: {
    origin?: string;
    /** Take the build as it is, whatever manifest an earlier one left. */
    ignoreManifest?: boolean;
    /** Also convert the main content of each page to markdown. */
    markdown?: boolean;
  } & BuildOptions = {},
): Promise<Site> {
  const files = new Set(await listFiles(dist));
  const read = (file: string) => readFile(join(dist, file), 'utf8');

  const manifest =
    files.has(MANIFEST_FILE) && !opts.ignoreManifest
      ? await readManifest(dist)
      : undefined;
  const origin = manifest?.origin ?? opts.origin;
  if (!origin)
    throw new Error(`vite-seo: no ${MANIFEST_FILE} in ${dist}; pass --origin`);
  const build: BuildOptions = manifest ?? opts;
  const site: Site = {
    dist,
    origin: originOf(origin),
    // A manifest's origin has no path: then that of the given URL counts.
    base: basePath(origin) || (opts.origin ? basePath(opts.origin) : ''),
    aliasHosts: build.aliasHosts ?? [],
    trailingSlash: build.trailingSlash ?? 'never',
    pages: [],
    byPath: new Map(),
    files,
    redirects: (build.redirects ?? []).map(({ from, to }) => ({ from, to })),
    dynamic: (manifest?.routes ?? [])
      .filter((route) => route.kind === 'dynamic')
      .map((route) => route.path),
    fromManifest: manifest !== undefined,
  };
  if (files.has('robots.txt'))
    site.robots = parseRobots(await read('robots.txt'));

  const listed = await listedUrls(site, read);
  const policy = keyPolicy(site.trailingSlash);
  const entries = manifest
    ? manifestEntries(manifest, files, policy)
    : htmlEntries(files, notFoundFile(files, opts.notFound), policy);
  const scanned = await mapParallel(entries, async (entry) => {
    const html = await read(entry.file);
    // A route of the manifest is a page whatever it holds.
    if (!manifest && !isDocument(html)) return undefined;
    const markdown = {
      url: pageUrl(site, entry.path),
      siteUrl: site.origin + site.base,
    };
    const page: SitePage = {
      ...scanPage(html, opts.markdown ? { markdown } : {}),
      ...entry,
      inSitemap: listed.has(site.origin + normalizePath(entry.path)),
    };
    return page;
  });
  for (const page of scanned) {
    if (!page || site.byPath.has(page.path)) continue;
    site.byPath.set(page.path, page);
    site.pages.push(page);
  }
  site.pages.sort((a, b) => (a.path < b.path ? -1 : 1));
  if (namesHtml(site)) site.htmlUrls = true;
  // A sitemap may list the page by the HTML file it is served from.
  for (const url of listed) {
    if (!url.startsWith(`${site.origin}/`)) continue;
    const page = pageAt(site, url.slice(site.origin.length));
    if (page) page.inSitemap = true;
  }
  return site;
}
