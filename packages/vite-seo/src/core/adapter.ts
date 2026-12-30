/** What a framework tells the core that the built HTML cannot. */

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
};

export type Adapter = {
  name: string;
  collect(ctx: AdapterContext): Promise<AdapterData>;
};
