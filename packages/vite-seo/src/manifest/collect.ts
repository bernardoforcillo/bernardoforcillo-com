/**
 * Gathers, during the build, everything `vite-seo finalize` needs to write
 * `site-manifest.json` once all pages are on disk. The result is plain JSON.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { PipelineOptions } from '../core/pipeline';
import { enumerateRoutes } from '../plugin/routes';
import type { EnumeratedRoute } from '../plugin/routes';
import type { MetadataRoute } from '../types';
import { decode, hostKey } from './hosts';
import { normalizePath, normalizePattern, underBase } from './path';
import type { TrailingSlash } from './path';
import type { SiteRedirect } from './types';

/** Where the inputs are written, relative to the client output directory. */
export const INPUTS_FILE = '.vite-seo/manifest-inputs.json';

export type ManifestOptions = {
  /** Default `"never"`. */
  trailingSlash?: TrailingSlash;
  /** Bare hostnames that also serve the site. */
  aliasHosts?: string[];
  redirects?: SiteRedirect[] | (() => SiteRedirect[] | Promise<SiteRedirect[]>);
  /** YYYY-MM-DD, for pages with no better date. */
  staticLastmod?: string;
  /** 404 file. Default: the first of `404.html` and `404/index.html` that exists. */
  notFound?: string;
  /** Default `true`. */
  precompress?: boolean;
};

/** An entry of `sitemap.ts`, with `lastModified` as a string. */
export type SitemapEntry = Omit<
  MetadataRoute.Sitemap[number],
  'lastModified'
> & { lastModified?: string };

export type ManifestInputs = {
  origin: string;
  /** The path the site is served under, as "/repo". Every other is under it. */
  base?: string;
  options: {
    trailingSlash: TrailingSlash;
    aliasHosts: string[];
    precompress: boolean;
    staticLastmod?: string;
    notFound?: string;
  };
  /** As enumerated from the route tree: TanStack form (`$param`), not normalized. */
  templates: EnumeratedRoute[];
  /** Normalized path to the `lastModified` of `sitemap.ts`. */
  lastmod: Record<string, string>;
  /**
   * Every `sitemap.ts` entry without a `#`, routes or not, so that the final
   * sitemap loses nothing. Keyed by normalized path (plus the query, if any);
   * by its URL as written for another host.
   */
  sitemap: Record<string, SitemapEntry>;
  /** Resolved, validated and normalized; `status` is always set. */
  redirects: SiteRedirect[];
  /** What `vite-seo finalize` runs the pipeline with. Default: everything on. */
  pipeline?: PipelineOptions;
};

function originOf(siteUrl: string): string | undefined {
  let url: URL;
  try {
    url = new URL(siteUrl);
  } catch {
    return undefined;
  }
  const bare =
    (url.protocol === 'http:' || url.protocol === 'https:') &&
    url.pathname === '/' &&
    !url.search &&
    !url.hash &&
    !url.username;
  return bare ? url.origin : undefined;
}

/** Why no manifest can be produced, or undefined when it can. */
export function manifestSkipReason(
  siteUrl: string | undefined,
  options: false | ManifestOptions | undefined,
): string | undefined {
  if (options === false) return 'the "manifest" option is false';
  if (!siteUrl) {
    return 'site manifest skipped: set the "siteUrl" option (or "manifest: false" to silence this)';
  }
  if (originOf(siteUrl) === undefined) {
    return `site manifest skipped: "siteUrl" must be an http(s) origin such as https://example.com, got "${siteUrl}"`;
  }
  return undefined;
}

const DATE = /^(\d{4}-\d{2}-\d{2})$/;
const DATE_TIME =
  /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?(Z|[+-]([01]\d|2[0-3]):[0-5]\d)$/;

/** A real calendar day, so that the server's date parser accepts it too. */
function isDay(day: string): boolean {
  const date = new Date(`${day}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === day
  );
}

/** Whether `text` is a date as a sitemap takes it: YYYY-MM-DD or RFC 3339. */
export function isLastmod(text: string): boolean {
  const match = DATE.exec(text) ?? DATE_TIME.exec(text);
  return match !== null && isDay(match[1]!);
}

function lastmodOf(value: string | Date, url: string): string {
  const text =
    value instanceof Date
      ? Number.isNaN(value.getTime())
        ? 'Invalid Date'
        : value.toISOString()
      : value;
  if (!isLastmod(text)) {
    throw new Error(
      `vite-seo: lastModified of "${url}" must be a Date, YYYY-MM-DD or RFC 3339 (such as 2026-01-31 or 2026-01-31T10:00:00Z), got "${text}"`,
    );
  }
  return text;
}

function readSitemap(
  sitemap: MetadataRoute.Sitemap,
  origin: string,
  aliasHosts: string[],
  policy: TrailingSlash,
  base: string,
): Pick<ManifestInputs, 'lastmod' | 'sitemap'> {
  const own = new URL(origin);
  const hosts = new Set(aliasHosts.map(hostKey));
  const lastmod = new Map<string, string>();
  const entries = new Map<string, SitemapEntry>();
  for (const { lastModified, ...rest } of sitemap) {
    const url = new URL(rest.url, own);
    // A part of a page does not belong in a sitemap.
    if (url.hash) continue;
    const entry: SitemapEntry = rest;
    if (lastModified !== undefined)
      entry.lastModified = lastmodOf(lastModified, rest.url);
    // Another site: kept, but it says nothing about a route.
    if (url.host !== own.host && !hosts.has(hostKey(url.hostname))) {
      entries.set(rest.url, entry);
      continue;
    }
    // A URL written without the origin may also leave out the base.
    const under =
      underBase(decode(url.pathname), base) ??
      (rest.url.startsWith('/') ? decode(url.pathname) : undefined);
    if (under === undefined) {
      entries.set(rest.url, entry);
      continue;
    }
    const path = normalizePath(under, policy);
    entries.set(path + url.search, entry);
    if (!url.search && entry.lastModified !== undefined)
      lastmod.set(path, entry.lastModified);
  }
  return {
    lastmod: Object.fromEntries(lastmod),
    sitemap: Object.fromEntries(entries),
  };
}

/** Same rule as the server's: a host name and nothing else. */
function isBareHost(host: string): boolean {
  return host
    .replace(/\.$/, '')
    .split('.')
    .every((label) => /^[A-Za-z0-9_-]+$/.test(label));
}

/** Parameter names of a `:name` / `*name` pattern, or undefined if it is invalid. */
function patternParams(pattern: string): string[] | undefined {
  const segments = pattern.split('/');
  const names: string[] = [];
  for (const [i, s] of segments.entries()) {
    if (!s.startsWith(':') && !s.startsWith('*')) continue;
    if (s.length === 1 || (s[0] === '*' && i !== segments.length - 1))
      return undefined;
    names.push(s.slice(1));
  }
  return names;
}

const ABSOLUTE = /^https?:\/\/([^/?#]+)([^?#]*)/i;

/** The checks of the server's `Validate` that need no route list. */
function checkRedirect(
  redirect: SiteRedirect,
  policy: TrailingSlash,
): Required<SiteRedirect> {
  const fail = (field: string, message: string): never => {
    throw new Error(
      `vite-seo: redirect from "${redirect.from}": "${field}" ${message}`,
    );
  };
  const status = redirect.status ?? 301;
  if (status !== 301 && status !== 308)
    fail('status', `must be 301 or 308, got ${status}`);

  if (!redirect.from.startsWith('/')) fail('from', 'must start with "/"');
  const params =
    patternParams(redirect.from) ??
    fail('from', 'needs named parameters, with "*name" only at the end');
  const from = normalizePattern(redirect.from, policy);

  let to = redirect.to;
  if (to.includes('\\')) fail('to', 'must not contain a backslash');
  const absolute = ABSOLUTE.exec(to);
  let path: string;
  if (absolute) {
    if (/\*|:(?!\d*$)/.test(absolute[1]!.replace(/^.*@|^\[.*\]/g, '')))
      fail('to', 'cannot have parameters in the host');
    path = absolute[2]!;
  } else {
    if (!to.startsWith('/') || to.startsWith('//'))
      fail(
        'to',
        `must be a route path or an absolute http(s) URL, got "${to}"`,
      );
    path = to.split(/[?#]/, 1)[0]!;
  }
  const used =
    patternParams(path) ??
    fail('to', 'needs named parameters, with "*name" only at the end');
  for (const name of used) {
    if (!params.includes(name))
      fail('to', `uses parameter "${name}", not defined in "from"`);
  }
  if (!absolute) to = normalizePattern(path, policy) + to.slice(path.length);
  return { from, to, status };
}

export async function collectManifestInputs(args: {
  siteUrl?: string;
  /** The path the site is served under, as "/repo". */
  base?: string;
  tree?: unknown;
  sitemap?: MetadataRoute.Sitemap;
  options?: false | ManifestOptions;
}): Promise<ManifestInputs | { skipped: string }> {
  const skipped = manifestSkipReason(args.siteUrl, args.options);
  if (skipped !== undefined) return { skipped };
  const origin = originOf(args.siteUrl!)!;
  const options = args.options || {};
  const policy = options.trailingSlash ?? 'never';
  if (!['never', 'always', 'ignore'].includes(policy)) {
    throw new Error(
      `vite-seo: "manifest.trailingSlash" must be never, always or ignore, got "${policy}"`,
    );
  }
  const aliasHosts = options.aliasHosts ?? [];
  for (const host of aliasHosts) {
    if (!isBareHost(host)) {
      throw new Error(
        `vite-seo: "manifest.aliasHosts" entries must be a bare hostname such as "www.example.com", without scheme, port, path or user, got "${host}"`,
      );
    }
  }
  const { staticLastmod, notFound } = options;
  if (
    staticLastmod !== undefined &&
    !(DATE.test(staticLastmod) && isDay(staticLastmod))
  ) {
    throw new Error(
      `vite-seo: "manifest.staticLastmod" must be YYYY-MM-DD, got "${staticLastmod}"`,
    );
  }

  const templates = args.tree ? await enumerateRoutes(args.tree) : [];

  const list =
    typeof options.redirects === 'function'
      ? await options.redirects()
      : (options.redirects ?? []);
  const redirects = list.map((r) => checkRedirect(r, policy));

  // Under "ignore" the server matches a redirect with or without the slash.
  const key = (path: string) =>
    policy === 'ignore' ? path.replace(/(?!^)\/$/, '') : path;
  // Instances of parametric routes are only known, and checked, at finalize.
  const routes = new Map(
    templates
      .filter((t) => !t.path.includes('$'))
      .map((t) => {
        const path = normalizePath(t.path, policy);
        return [key(path), path] as const;
      }),
  );
  const seen = new Set<string>();
  for (const { from } of redirects) {
    if (seen.has(from))
      throw new Error(`vite-seo: duplicate redirect from "${from}"`);
    seen.add(from);
    const route = routes.get(key(from));
    if (route !== undefined) {
      throw new Error(
        `vite-seo: redirect from "${from}" shadows the route "${route}": remove the redirect or the page`,
      );
    }
  }

  return {
    origin,
    ...(args.base && { base: args.base }),
    options: {
      trailingSlash: policy,
      aliasHosts,
      precompress: options.precompress ?? true,
      ...(staticLastmod !== undefined && { staticLastmod }),
      ...(notFound !== undefined && { notFound }),
    },
    templates,
    ...readSitemap(
      args.sitemap ?? [],
      origin,
      aliasHosts,
      policy,
      args.base ?? '',
    ),
    redirects,
  };
}

/** Reads the inputs the build left in its client output directory. */
export async function readManifestInputs(
  dist: string,
): Promise<ManifestInputs> {
  const file = join(dist, INPUTS_FILE);
  try {
    return JSON.parse(await readFile(file, 'utf8')) as ManifestInputs;
  } catch (err) {
    throw new Error(
      `vite-seo: cannot read ${file} (it needs "siteUrl" and pipeline: "cli"; by default the plugin finishes the build itself and removes it): ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
}
