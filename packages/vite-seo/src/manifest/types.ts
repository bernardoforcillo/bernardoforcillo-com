/**
 * `site-manifest.json` version 2. The contract is
 * `schema/site-manifest.v2.schema.json`, a copy of the one in Amaro
 * (`addons/site`); these types mirror it field for field.
 */
export type SiteManifest = {
  $schema?: string;
  version: 2;
  /** Canonical origin: http or https, no path, query or trailing slash. */
  origin: string;
  /** Defaults to "never". */
  trailingSlash?: 'never' | 'always' | 'ignore';
  /** Bare hostnames. */
  aliasHosts?: string[];
  /** RFC 3339 date-time. */
  generatedAt: string;
  routes: SiteRoute[];
  redirects?: SiteRedirect[];
  /** Relative path of the 404 file. */
  notFound?: string;
};

/** One URL the site answers, backed by a file in the build. */
export type SiteRoute = {
  /** Dynamic routes may use `:name` (one segment) and a final `*name`. */
  path: string;
  /** Relative file in the build, without "..". */
  file: string;
  kind: 'static' | 'dynamic';
  index: boolean;
  canonical?: string;
  /** YYYY-MM-DD or RFC 3339. */
  lastmod?: string;
  alternates?: SiteAlternate[];
  headers?: Record<string, string>;
  /** Only valid on dynamic routes. */
  head?: SiteHead;
};

/** Another representation of a route. */
export type SiteAlternate = {
  path: string;
  type: string;
};

export type SiteRedirect = {
  /** Supports `:name` (one segment) and `*name` (the rest of the path). */
  from: string;
  to: string;
  /** Defaults to 301. */
  status?: 301 | 308;
};

/**
 * The head of a dynamic route. Unlike `Head`, every list is optional and there
 * is no `cache`: the schema rejects it.
 */
export type SiteHead = {
  meta?: Record<string, string>[];
  links?: Record<string, string>[];
  scripts?: SiteScript[];
};

export type SiteScript = {
  type: string;
  children: string;
};
