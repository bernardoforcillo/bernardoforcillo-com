/**
 * The step after the build: with every page on disk, writes
 * `site-manifest.json` and `sitemap.xml`.
 */
import { readFileSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { completable } from '../complete/head';
import { type Page, scanPage } from '../core/page';
import {
  type Site,
  isIndexFile,
  loadSite,
  pageUrl,
  redirectSource,
} from '../core/site';
import { type PageDates, ownLastmod, sitemapFiles } from '../generate/sitemap';
import type { MetadataRoute } from '../types';
import type { ManifestInputs } from './collect';
import { decode, hostKey, notFoundFile } from './hosts';
import {
  insideBuild,
  matchPattern,
  normalizePath,
  slashForms,
  underBase,
} from './path';
import type { SiteManifest, SiteRedirect, SiteRoute } from './types';

export const MANIFEST_FILE = 'site-manifest.json';
export const SITEMAP_FILE = 'sitemap.xml';

type Warn = (message: string) => void;

const FOREIGN_SITEMAP =
  'vite-seo owns sitemap.xml: turn off every other generator of it (TanStack Start: "sitemap.enabled: false"; also remove any public/sitemap.xml), or set the plugin option "manifest: false" to keep it';

const trim = (path: string) => path.replace(/(?!^)\/$/, '');

/** The path itself and, under "ignore", its other trailing slash form. */
const forms = (path: string, ignore: boolean): string[] =>
  ignore ? slashForms(path) : [path];

/** The path of `url` if it is on this site, or undefined. */
function ownPath(url: URL, inputs: ManifestInputs): string | undefined {
  const own = new URL(inputs.origin);
  const alias = inputs.options.aliasHosts.map(hostKey);
  if (url.host !== own.host && !alias.includes(hostKey(url.hostname)))
    return undefined;
  const path = underBase(decode(url.pathname), inputs.base ?? '');
  return path === undefined
    ? undefined
    : normalizePath(path, inputs.options.trailingSlash);
}

/** A route, the page it serves, and whether the sitemap may list it. */
type Entry = { route: SiteRoute; page: Page; listed: boolean };

function staticRoutes(
  site: Site,
  inputs: ManifestInputs,
  notFound: string | undefined,
): Entry[] {
  const { trailingSlash } = inputs.options;
  const pages = new Map(site.pages.map((page) => [page.file, page]));
  const entries: Entry[] = [];
  for (const file of site.files) {
    if (file === notFound) continue;
    if (!isIndexFile(file)) continue;
    const dir = file.slice(0, -'index.html'.length).replace(/\/$/, '');
    const path = normalizePath(`/${dir}`, trailingSlash);
    // The site leaves out what is no HTML document; here it is still a route.
    const page =
      pages.get(file) ?? scanPage(readFileSync(join(site.dist, file), 'utf8'));
    const route: SiteRoute = {
      path,
      file,
      kind: 'static',
      index: !page.robots.noindex,
    };
    // A page that sends its visitors on, or names another one, is not listed.
    let listed = route.index && page.refresh === undefined;
    if (page.canonical !== undefined) {
      // A canonical on another site is not a route of this one.
      let url: URL;
      try {
        url = new URL(page.canonical, pageUrl(site, path));
      } catch (err) {
        throw new Error(
          `vite-seo: ${file}: canonical "${page.canonical}" is not a valid URL`,
          { cause: err },
        );
      }
      const canonical = ownPath(url, inputs);
      // A noindex page naming itself says nothing, and the server's check
      // rejects a canonical that points to an index:false route.
      const self = canonical !== undefined && trim(canonical) === trim(path);
      if (canonical !== undefined && (route.index || !self))
        route.canonical = canonical;
      listed &&= self;
    }
    const markdown = (
      dir ? [`${dir}.md`, `${dir}/index.md`] : ['index.md']
    ).find((f) => site.files.has(f));
    if (markdown)
      route.alternates = [{ path: `/${markdown}`, type: 'text/markdown' }];
    entries.push({ route, page, listed });
  }
  return entries.sort((a, b) => (a.route.path < b.route.path ? -1 : 1));
}

/** The listed pages built as "about.html", which the manifest has no route for. */
const flatPages = (site: Site): Entry[] =>
  site.pages
    .filter(
      (page) =>
        !isIndexFile(page.file) &&
        completable(site, page) &&
        !redirectSource(site, page.path),
    )
    .map((page) => ({
      route: { path: page.path, file: page.file, kind: 'static', index: true },
      page,
      listed: true,
    }));

/**
 * The page's own date (`ownLastmod`), else for a page with pages under it the
 * latest own date of the indexable ones, else `staticLastmod`, else nothing.
 * Never the build date.
 */
function setLastmod(
  entries: Entry[],
  inputs: ManifestInputs,
  content: Record<string, string>,
  pages?: PageDates,
): void {
  const { trailingSlash, staticLastmod } = inputs.options;
  const sources = { explicit: inputs.lastmod, content, pages };
  const ignore = trailingSlash === 'ignore';
  const routes = entries.map(({ route }) => route);
  const own = new Map(
    entries.map(({ route, page }) => [
      route,
      inputs.lastmod[`/${route.file}`] ??
        ownLastmod(route.path, page, sources, ignore),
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
        const own = inputs.origin + (inputs.base ?? '');
        const back = ownPath(
          new URL(target.startsWith('/') ? own + target : target),
          inputs,
        );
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

/** The language alternates the page declares, as absolute URLs. */
export function pageLanguages(
  page: Page,
  url: string,
): Record<string, string> | undefined {
  const languages: Record<string, string> = {};
  for (const { lang, href } of page.hreflang)
    if (URL.canParse(href, url)) languages[lang] ??= new URL(href, url).href;
  return Object.keys(languages).length > 0 ? languages : undefined;
}

/** The pages to list, with what `sitemap.ts` says about each. */
function sitemapOf(
  site: Site,
  entries: Entry[],
  inputs: ManifestInputs,
  warn: Warn,
): MetadataRoute.Sitemap {
  const ignore = inputs.options.trailingSlash === 'ignore';
  const unused = new Map(Object.entries(inputs.sitemap));
  const base = inputs.base ?? '';
  const absolute = (href: string) =>
    href.startsWith('/') && !href.startsWith('//')
      ? inputs.origin + base + (underBase(href, base) ?? href)
      : href;

  const out: MetadataRoute.Sitemap = [];
  for (const { route, page, listed } of entries) {
    if (!listed) continue;
    const keys = [...forms(route.path, ignore), `/${route.file}`];
    const entry = keys.map((k) => inputs.sitemap[k]).find((e) => e);
    for (const key of keys) unused.delete(key);
    const url = pageUrl(site, route.path);
    const languages = entry?.alternates?.languages ?? pageLanguages(page, url);
    out.push({
      url,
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
export async function replaceFile(
  site: Site,
  file: string,
  body: string,
): Promise<void> {
  if (!insideBuild(file))
    throw new Error(`vite-seo: "${file}" is outside the build`);
  for (const sibling of [`${file}.br`, `${file}.gz`])
    if (site.files.delete(sibling))
      await rm(join(site.dist, sibling), { force: true });
  const target = join(site.dist, file);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, body);
}

/** The time of the build, or that of `SOURCE_DATE_EPOCH` when it is set. */
function buildTime(): string {
  const epoch = process.env.SOURCE_DATE_EPOCH;
  if (!epoch) return new Date().toISOString();
  const date = new Date(Number(epoch) * 1000);
  if (Number.isNaN(date.getTime()))
    throw new Error(
      `vite-seo: SOURCE_DATE_EPOCH must be a number of seconds, got "${epoch}"`,
    );
  return date.toISOString();
}

/** What is written of a site: the manifest, and the sitemap as file → XML. */
type ManifestOutput = {
  manifest: SiteManifest;
  sitemap: Map<string, string>;
  /** The HTML files of the pages in the sitemap. */
  listed: Set<string>;
};

export function manifestOf(
  site: Site,
  inputs: ManifestInputs,
  content: Record<string, string>,
  warn: Warn,
  pages?: PageDates,
): ManifestOutput {
  const notFound = notFoundFile(site.files, inputs.options.notFound);
  const entries = staticRoutes(site, inputs, notFound);
  const flat = flatPages(site);
  if (flat.length)
    warn(
      `pages not built as index.html have no route in ${MANIFEST_FILE}: ${flat.map(({ route }) => route.file).join(', ')}`,
    );
  const all = [...entries, ...flat].sort((a, b) =>
    a.route.path < b.route.path ? -1 : 1,
  );
  setLastmod(all, inputs, content, pages);
  const routes = entries.map(({ route }) => route);
  checkRedirects(routes, inputs);
  warnOmitted(routes, inputs, notFound, warn);

  const { trailingSlash, aliasHosts } = inputs.options;
  const manifest: SiteManifest = {
    version: 2,
    origin: inputs.origin,
    trailingSlash,
    ...(aliasHosts.length > 0 && { aliasHosts }),
    generatedAt: buildTime(),
    routes,
    ...(inputs.redirects.length > 0 && { redirects: inputs.redirects }),
    ...(notFound !== undefined && { notFound }),
  };
  const sitemap = sitemapFiles(
    sitemapOf(site, all, inputs, warn),
    site.origin + site.base,
  );
  const listed = new Set(
    all.filter((entry) => entry.listed).map(({ route }) => route.file),
  );
  return { manifest, sitemap, listed };
}

/** Fails when one of our `files` is already in the build, by another hand. */
export function refuseForeign(site: Site, files: Iterable<string>): void {
  for (const file of files)
    if (site.files.has(file))
      throw new Error(
        `vite-seo: ${file} is already in the build. ${FOREIGN_SITEMAP}`,
      );
}

/** Writes the manifest and the sitemap; returns the names of their files. */
export async function writeManifest(
  site: Site,
  { manifest, sitemap }: ManifestOutput,
): Promise<string[]> {
  refuseForeign(site, sitemap.keys());
  await replaceFile(
    site,
    MANIFEST_FILE,
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  for (const [name, xml] of sitemap) {
    await replaceFile(site, name, xml);
    if ((await readFile(join(site.dist, name), 'utf8')) !== xml) {
      throw new Error(
        `vite-seo: ${name} was overwritten while it was being written. ${FOREIGN_SITEMAP}`,
      );
    }
  }
  return [MANIFEST_FILE, ...sitemap.keys()];
}

export async function finalizeManifest(
  dist: string,
  inputs: ManifestInputs,
  warn: Warn = (message) => console.warn(`vite-seo: ${message}`),
): Promise<SiteManifest> {
  const { trailingSlash, aliasHosts, notFound } = inputs.options;
  const site = await loadSite(dist, {
    origin: inputs.origin + (inputs.base ?? ''),
    trailingSlash,
    aliasHosts,
    redirects: inputs.redirects,
    notFound,
    ignoreManifest: true, // It is replaced below.
  });
  refuseForeign(site, [SITEMAP_FILE]);
  const output = manifestOf(site, inputs, {}, warn);
  await writeManifest(site, output);
  return output.manifest;
}
