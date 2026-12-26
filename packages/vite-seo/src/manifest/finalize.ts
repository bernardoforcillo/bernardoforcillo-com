/**
 * The step after the build: with every page on disk, writes
 * `site-manifest.json` and `sitemap.xml`.
 */
import { readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { sitemapToXml } from '../plugin/serialize';
import type { MetadataRoute } from '../types';
import type { ManifestInputs } from './collect';
import { matchPattern, normalizePath } from './path';
import { listFiles } from './precompress';
import { scanHtml } from './scan-html';
import type { SiteManifest, SiteRedirect, SiteRoute } from './types';

const MANIFEST_FILE = 'site-manifest.json';
const SITEMAP_FILE = 'sitemap.xml';
const NOT_FOUND = ['404.html', '404/index.html'];

type Warn = (message: string) => void;

const FOREIGN_SITEMAP =
  'vite-seo finalize owns sitemap.xml: turn off every other generator of it (TanStack Start: "sitemap.enabled: false"; also remove any public/sitemap.xml) and run finalize after the whole build';

const trim = (path: string) => path.replace(/(?!^)\/$/, '');

/** The path itself and, under "ignore", its other trailing slash form. */
function forms(path: string, ignore: boolean): string[] {
  if (!ignore || path === '/') return [path];
  return [path, path.endsWith('/') ? path.slice(0, -1) : `${path}/`];
}

function decode(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

const hostKey = (host: string) => host.toLowerCase().replace(/\.$/, '');

/** The path of `url` if it is on this site, or undefined. */
function ownPath(url: URL, inputs: ManifestInputs): string | undefined {
  const own = new URL(inputs.origin);
  const alias = inputs.options.aliasHosts.map(hostKey);
  if (url.host !== own.host && !alias.includes(hostKey(url.hostname)))
    return undefined;
  return normalizePath(decode(url.pathname), inputs.options.trailingSlash);
}

function notFoundFile(
  files: Set<string>,
  option: string | undefined,
): string | undefined {
  if (option === undefined) return NOT_FOUND.find((f) => files.has(f));
  const name = option.replace(/^\.?\//, '');
  if (!files.has(name))
    throw new Error(
      `vite-seo: "manifest.notFound" file "${option}" is not in the build`,
    );
  return name;
}

async function staticRoutes(
  dist: string,
  inputs: ManifestInputs,
  files: Set<string>,
  notFound: string | undefined,
): Promise<SiteRoute[]> {
  const { trailingSlash } = inputs.options;
  const routes: SiteRoute[] = [];
  for (const file of files) {
    if (file === notFound) continue;
    if (file !== 'index.html' && !file.endsWith('/index.html')) continue;
    const dir = file.slice(0, -'index.html'.length).replace(/\/$/, '');
    const path = normalizePath(`/${dir}`, trailingSlash);
    const facts = scanHtml(await readFile(join(dist, file), 'utf8'));
    const route: SiteRoute = {
      path,
      file,
      kind: 'static',
      index: !facts.noindex,
    };
    if (facts.canonical !== undefined) {
      // A canonical on another site is not a route of this one.
      let url: URL;
      try {
        url = new URL(facts.canonical, inputs.origin + path);
      } catch (err) {
        throw new Error(
          `vite-seo: ${file}: canonical "${facts.canonical}" is not a valid URL`,
          { cause: err },
        );
      }
      const canonical = ownPath(url, inputs);
      // A noindex page naming itself says nothing, and the server's check
      // rejects a canonical that points to an index:false route.
      const self = canonical !== undefined && trim(canonical) === trim(path);
      if (canonical !== undefined && (route.index || !self))
        route.canonical = canonical;
    }
    const markdown = (
      dir ? [`${dir}.md`, `${dir}/index.md`] : ['index.md']
    ).find((f) => files.has(f));
    if (markdown)
      route.alternates = [{ path: `/${markdown}`, type: 'text/markdown' }];
    routes.push(route);
  }
  return routes.sort((a, b) => (a.path < b.path ? -1 : 1));
}

/**
 * `sitemap.ts`, else for a page with pages under it the latest `sitemap.ts`
 * date of the indexable ones, else `staticLastmod`, else nothing. Never the
 * build date.
 */
function setLastmod(routes: SiteRoute[], inputs: ManifestInputs): void {
  const { trailingSlash, staticLastmod } = inputs.options;
  const own = new Map(
    routes.map((route) => [
      route,
      forms(route.path, trailingSlash === 'ignore')
        .map((p) => inputs.lastmod[p])
        .find((v) => v !== undefined),
    ]),
  );
  const later = (a: string | undefined, b: string) =>
    a === undefined || Date.parse(b) > Date.parse(a) ? b : a;
  for (const route of routes) {
    let lastmod = own.get(route);
    if (lastmod === undefined) {
      const prefix = `${trim(route.path).replace(/\/$/, '')}/`;
      for (const child of routes) {
        if (child === route || !child.index) continue;
        const date = own.get(child);
        if (date !== undefined && trim(child.path).startsWith(prefix))
          lastmod = later(lastmod, date);
      }
    }
    lastmod ??= staticLastmod;
    if (lastmod !== undefined) route.lastmod = lastmod;
  }
}

/**
 * Templates with no prerendered page are left out of the manifest: static ones
 * have no file, and there is no shell file to serve dynamic ones with.
 */
function warnOmitted(
  routes: SiteRoute[],
  inputs: ManifestInputs,
  notFound: string | undefined,
  warn: Warn,
): void {
  const { trailingSlash } = inputs.options;
  const pattern = (path: string) =>
    normalizePath(path, trailingSlash)
      .split('/')
      .map((s) =>
        s === '$' ? '*splat' : s.startsWith('$') ? `:${s.slice(1)}` : s,
      )
      .join('/');
  const pages = routes.map((r) => trim(r.path));
  const literal = new Set(
    inputs.templates
      .filter((t) => !t.path.includes('$'))
      .map((t) => trim(normalizePath(t.path, trailingSlash))),
  );
  const notFoundPath = notFound?.replace(/(\/index)?\.html$/, '');
  const omitted = inputs.templates
    .map((t) => trim(pattern(t.path)))
    .filter((p) => {
      if (p === `/${notFoundPath}`) return false;
      if (literal.has(p)) return !pages.includes(p);
      return !pages.some((page) => !literal.has(page) && matchPattern(p, page));
    });
  if (omitted.length > 0) {
    warn(
      `routes without a prerendered page are left out of ${MANIFEST_FILE}: ${[...new Set(omitted)].sort().join(', ')}`,
    );
  }
}

/** The redirect the server would answer `path` with: exact first, then patterns. */
function findRedirect(redirects: SiteRedirect[], path: string) {
  const exact = redirects.find(
    (r) => !/\/[:*]/.test(r.from) && r.from === path,
  );
  if (exact) return { redirect: exact, params: {} };
  for (const redirect of redirects) {
    if (!/\/[:*]/.test(redirect.from)) continue;
    const params = matchPattern(redirect.from, path);
    if (params) return { redirect, params };
  }
  return undefined;
}

/** The server's rules that need the route list (its `redirect-shadow` and `Validate`). */
function checkRedirects(routes: SiteRoute[], inputs: ManifestInputs): void {
  const ignore = inputs.options.trailingSlash === 'ignore';
  const paths = new Set(routes.map((r) => r.path));
  for (const { path } of routes) {
    for (const [i, form] of forms(path, ignore).entries()) {
      const found = findRedirect(inputs.redirects, form);
      if (!found) continue;
      const { from, to } = found.redirect;
      // Found through the other slash form and leading back: it only adds or
      // removes the slash, and the server does not apply it to this path.
      if (i > 0) {
        const target = to.replace(
          /\/[:*]([^/?#]+)/g,
          (whole, name: string) =>
            `/${(found.params as Record<string, string>)[name] ?? whole.slice(1)}`,
        );
        const back = ownPath(new URL(target, inputs.origin), inputs);
        if (back !== undefined && trim(back) === trim(path)) continue;
      }
      throw new Error(
        `vite-seo: redirect from "${from}" shadows the route "${path}": remove the redirect or the page`,
      );
    }
  }
  for (const { from, to } of inputs.redirects) {
    if (!to.startsWith('/')) continue;
    const path = to.split(/[?#]/, 1)[0]!;
    if (/\/[:*]/.test(path) || paths.has(path)) continue;
    throw new Error(
      `vite-seo: redirect from "${from}" points to "${path}", which is not a page of the build`,
    );
  }
}

/** The indexable routes, with what `sitemap.ts` says about each. */
function sitemapOf(
  routes: SiteRoute[],
  inputs: ManifestInputs,
  warn: Warn,
): MetadataRoute.Sitemap {
  const ignore = inputs.options.trailingSlash === 'ignore';
  const unused = new Map(Object.entries(inputs.sitemap));
  const absolute = (href: string) =>
    href.startsWith('/') && !href.startsWith('//')
      ? inputs.origin + href
      : href;

  const out: MetadataRoute.Sitemap = [];
  for (const route of routes) {
    if (!route.index) continue;
    const keys = forms(route.path, ignore);
    const entry = keys.map((k) => inputs.sitemap[k]).find((e) => e);
    for (const key of keys) unused.delete(key);
    const languages = entry?.alternates?.languages;
    out.push({
      url:
        inputs.origin +
        encodeURI(route.path).replace(/\?/g, '%3F').replace(/#/g, '%23'),
      lastModified: route.lastmod,
      changeFrequency: entry?.changeFrequency,
      priority: entry?.priority,
      ...(languages && {
        alternates: {
          languages: Object.fromEntries(
            Object.entries(languages).map(([lang, href]) => [
              lang,
              absolute(href as string),
            ]),
          ),
        },
      }),
    });
  }
  if (unused.size > 0) {
    warn(
      `sitemap.ts entries that are not an indexable page of the build are left out of ${SITEMAP_FILE}: ${[...unused.values()].map((e) => e.url).join(', ')}`,
    );
  }
  return out;
}

/** Writes a file of ours, without the compressed siblings of an older one. */
async function replace(file: string, body: string): Promise<void> {
  await Promise.all(
    ['.br', '.gz'].map((ext) => rm(file + ext, { force: true })),
  );
  await writeFile(file, body);
}

export async function finalizeManifest(
  dist: string,
  inputs: ManifestInputs,
  warn: Warn = (message) => console.warn(`vite-seo: ${message}`),
): Promise<SiteManifest> {
  const files = new Set(await listFiles(dist));
  if (files.has(SITEMAP_FILE)) {
    throw new Error(
      `vite-seo: ${SITEMAP_FILE} is already in the build. ${FOREIGN_SITEMAP}`,
    );
  }
  const notFound = notFoundFile(files, inputs.options.notFound);
  const routes = await staticRoutes(dist, inputs, files, notFound);
  setLastmod(routes, inputs);
  checkRedirects(routes, inputs);
  warnOmitted(routes, inputs, notFound, warn);

  const { trailingSlash, aliasHosts } = inputs.options;
  const manifest: SiteManifest = {
    version: 2,
    origin: inputs.origin,
    trailingSlash,
    ...(aliasHosts.length > 0 && { aliasHosts }),
    generatedAt: new Date().toISOString(),
    routes,
    ...(inputs.redirects.length > 0 && { redirects: inputs.redirects }),
    ...(notFound !== undefined && { notFound }),
  };
  await replace(
    join(dist, MANIFEST_FILE),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );

  const xml = sitemapToXml(sitemapOf(routes, inputs, warn));
  const sitemapFile = join(dist, SITEMAP_FILE);
  await replace(sitemapFile, xml);
  if ((await readFile(sitemapFile, 'utf8')) !== xml) {
    throw new Error(
      `vite-seo: ${SITEMAP_FILE} was overwritten while it was being written. ${FOREIGN_SITEMAP}`,
    );
  }
  return manifest;
}
