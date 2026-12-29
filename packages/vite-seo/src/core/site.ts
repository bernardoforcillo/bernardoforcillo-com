/** A built site as the checks see it: its pages, files and routing. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { type TrailingSlash, normalizePath } from '../manifest/path';
import { listFiles } from '../manifest/precompress';
import type { SiteManifest } from '../manifest/types';
import { type Page, scanPage } from './page';
import { type Robots, parseRobots } from './robots';

export type SitePage = Page & {
  path: string;
  file: string;
  notFound: boolean;
  inSitemap: boolean;
};

export type Site = {
  dist: string;
  origin: string;
  aliasHosts: string[];
  trailingSlash: TrailingSlash;
  /** Sorted by path. */
  pages: SitePage[];
  byPath: Map<string, SitePage>;
  /** Every file in dist, posix, relative. */
  files: Set<string>;
  redirects: { from: string; to: string }[];
  /** The parsed robots.txt, if there is one. */
  robots?: Robots;
  fromManifest: boolean;
};

/** A page before it is read. */
type Entry = { path: string; file: string; notFound: boolean };

const MANIFEST_FILE = 'site-manifest.json';
const NOT_FOUND = ['404.html', '404/index.html'];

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

function decode(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

const hostKey = (host: string) => host.toLowerCase().replace(/\.$/, '');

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
  from.pathname = base.replace(/%/g, '%25');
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
  return normalizePath(decode(url.pathname), site.trailingSlash);
}

const pathOfFile = (file: string, policy: TrailingSlash) =>
  normalizePath(`/${file.replace(/(^|\/)index\.html$|\.html$/, '')}`, policy);

function htmlEntries(files: Set<string>): Entry[] {
  const notFound = NOT_FOUND.find((f) => files.has(f));
  const isIndex = (file: string) => /(^|\/)index\.html$/.test(file);
  // Of the files that answer one path, the first wins: the not-found page,
  // then the directory index.
  const rank = (file: string) =>
    file === notFound ? 0 : isIndex(file) ? 1 : 2;
  return [...files]
    .filter((file) => file.endsWith('.html'))
    .sort((a, b) => rank(a) - rank(b))
    .map((file) => ({
      path: pathOfFile(file, 'never'),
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
    .map((route) => ({
      path: normalizePath(route.path, policy),
      file: inBuild(route.file),
      notFound: false,
    }));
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
  try {
    return JSON.parse(text) as SiteManifest;
  } catch (err) {
    throw new Error(`vite-seo: ${MANIFEST_FILE} is not valid JSON`, {
      cause: err,
    });
  }
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

/** The absolute URLs of the `<loc>` elements, as origin plus decoded path. */
function sitemapUrls(xml: string): Set<string> {
  const urls = new Set<string>();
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
      const url = new URL(text.trim());
      urls.add(url.origin + normalizePath(decode(url.pathname)));
    } catch {
      // A relative or broken <loc> names no page.
    }
  }
  return urls;
}

export async function loadSite(
  dist: string,
  opts: { origin?: string } = {},
): Promise<Site> {
  const files = new Set(await listFiles(dist));
  const read = (file: string) => readFile(join(dist, file), 'utf8');

  const manifest = files.has(MANIFEST_FILE)
    ? await readManifest(dist)
    : undefined;
  const origin = manifest?.origin ?? opts.origin;
  if (!origin)
    throw new Error(`vite-seo: no ${MANIFEST_FILE} in ${dist}; pass --origin`);
  const site: Site = {
    dist,
    origin: originOf(origin),
    aliasHosts: manifest?.aliasHosts ?? [],
    trailingSlash: manifest?.trailingSlash ?? 'never',
    pages: [],
    byPath: new Map(),
    files,
    redirects: (manifest?.redirects ?? []).map(({ from, to }) => ({
      from,
      to,
    })),
    fromManifest: manifest !== undefined,
  };
  if (files.has('robots.txt'))
    site.robots = parseRobots(await read('robots.txt'));

  const listed = files.has('sitemap.xml')
    ? sitemapUrls(await read('sitemap.xml'))
    : new Set<string>();
  const entries = manifest
    ? manifestEntries(manifest, files, site.trailingSlash)
    : htmlEntries(files);
  for (const entry of entries) {
    if (site.byPath.has(entry.path)) continue;
    const page: SitePage = {
      ...scanPage(await read(entry.file)),
      ...entry,
      inSitemap: listed.has(site.origin + normalizePath(entry.path)),
    };
    site.byPath.set(page.path, page);
    site.pages.push(page);
  }
  site.pages.sort((a, b) => (a.path < b.path ? -1 : 1));
  return site;
}
