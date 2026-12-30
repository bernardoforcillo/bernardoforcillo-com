/** The head tags a page lacks and the build knows. */
import { documentUrl } from '../check/rules/resolve';
import { redirects } from '../check/rules/subjects';
import type { Page } from '../core/page';
import { type Site, type SitePage, ownPath, pageUrl } from '../core/site';
import { escapeAttr } from './html';
import type { Addition, CompleteKind, CompleteOptions } from './types';

/** Whether the page stands for itself in search, so may be completed. */
export const completable = (site: Site, page: SitePage): boolean =>
  !page.notFound && !page.robots.noindex && !redirects(site, page);

/** The URL of a completable page: its canonical, made absolute, or its own. */
export function canonicalUrl(site: Site, page: SitePage): string {
  const own = pageUrl(site, page.path);
  const { canonical } = page;
  if (!canonical || canonical.startsWith('#')) return own;
  if (URL.canParse(canonical)) return canonical;
  const base = documentUrl(site, page);
  if (!URL.canParse(canonical, base)) return own;
  const url = new URL(canonical, base).href;
  // `ownPaths` also takes a URL relative to the page's directory form.
  return ownPath(site, url, page.path) === page.path ? url : own;
}

export function headTags(
  site: Site,
  page: SitePage,
  opts: CompleteOptions,
): {
  tags: string[];
  added: Addition[];
  patch: Partial<Pick<Page, 'canonical' | 'og' | 'markdownAlternate'>>;
} {
  const tags: string[] = [];
  const added: Addition[] = [];
  const patch: ReturnType<typeof headTags>['patch'] = {};
  if (!completable(site, page)) return { tags, added, patch };

  const add = (
    kind: CompleteKind,
    has: string | undefined,
    value: string | undefined,
    tag: (value: string) => string,
  ): boolean => {
    if (!opts.kinds[kind] || has !== undefined || value === undefined)
      return false;
    tags.push(tag(escapeAttr(value)));
    added.push({ page: page.path, kind, detail: value });
    return true;
  };
  const addOg = (kind: CompleteKind, property: string, value?: string) => {
    const tag = (v: string) => `<meta property="${property}" content="${v}">`;
    if (add(kind, page.og[property], value, tag))
      patch.og = { ...page.og, ...patch.og, [property]: value as string };
  };

  const url = canonicalUrl(site, page);
  const copy = opts.markdown.get(page.path);
  if (
    add(
      'canonical',
      page.canonical,
      url,
      (v) => `<link rel="canonical" href="${v}">`,
    )
  )
    patch.canonical = url;
  addOg('ogUrl', 'og:url', url);
  addOg('ogSiteName', 'og:site_name', opts.site?.name);
  if (
    add(
      'markdownLink',
      page.markdownAlternate,
      copy,
      (v) => `<link rel="alternate" type="text/markdown" href="${v}">`,
    )
  )
    patch.markdownAlternate = copy;
  return { tags, added, patch };
}
