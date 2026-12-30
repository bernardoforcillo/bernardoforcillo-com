/** What a framework tells the core that the built HTML cannot. */

import type { ContentEntry, Head } from '../types';

/** A page's markdown from its source, better than that made from the HTML. */
export type MarkdownSource = {
  /** The path of the page. */
  path: string;
  /** A whole `.md` document, frontmatter included. */
  body: string;
  /** Its file in the build, when not the one named after the path. */
  file?: string;
  /** The name of the adapter, for the notices. */
  from: string;
};

export type AdapterData = {
  markdown?: MarkdownSource[];
  /** Page path to the date of its content. */
  lastmod?: Record<string, string>;
};

export type AdapterContext = {
  /** The Vite root. */
  root: string;
  siteUrl?: string;
  /** Imports a module of the site, through Vite. */
  load(id: string): Promise<Record<string, unknown>>;
  mode: 'build' | 'dev';
  /** Reports a problem that does not stop the build. */
  warn(message: string): void;
};

/** A route of the framework, one page or, with parameters, many. */
export type RouteTemplate = {
  /** With its parameters as `$name`. */
  path: string;
  /** Whether its head and content depend on the request or on loaded data. */
  dynamic: boolean;
  /** Merged head of the route and its parents (static routes only). */
  head?: Head;
};

export type AdapterRoutes = {
  templates?: RouteTemplate[];
  /** Pages for the convention files, and for the markdown copies. */
  pages?: ContentEntry[];
};

export type Adapter = {
  name: string;
  /** Before the convention files, in build and dev. */
  routes?(ctx: AdapterContext): Promise<AdapterRoutes>;
  /** For the pipeline, in the client build only. */
  collect?(ctx: AdapterContext): Promise<AdapterData>;
};
