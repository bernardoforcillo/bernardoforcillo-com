/** What completion may add to a page. */

/** In the order in which the tags are added. */
export const COMPLETE_KINDS = [
  'canonical',
  'ogUrl',
  'ogSiteName',
  'markdownLink',
  'graph',
  'fields',
  'breadcrumbs',
] as const;

export type CompleteKind = (typeof COMPLETE_KINDS)[number];

/** Something added to a page, for the build report. */
export type Addition = { page: string; kind: CompleteKind; detail: string };

/** Who the site is: what its pages have in common in their JSON-LD. */
export type SiteIdentity = {
  name: string;
  /** Default "Organization". */
  type?: 'Organization' | 'Person';
  /** An absolute or root-relative URL. */
  logo?: string;
  sameAs?: string[];
  author?: { name: string; url?: string; sameAs?: string[] };
};

export type CompleteOptions = {
  kinds: Record<CompleteKind, boolean>;
  site?: SiteIdentity;
  /**
   * Page path to the root-relative URL of its markdown copy, base included and
   * encoded: `encodeURI(site.base + '/' + copy.file)`.
   */
  markdown: Map<string, string>;
};
