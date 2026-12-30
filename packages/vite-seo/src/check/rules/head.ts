/** Titles, descriptions and headings. */
import type { Site, SitePage } from '../../core/site';
import type { Rule } from '../types';
import { ownPaths } from './resolve';
import { canonicalized, indexable } from './subjects';

const TITLE = 'https://developers.google.com/search/docs/appearance/title-link';
const SNIPPET = 'https://developers.google.com/search/docs/appearance/snippet';
const STARTER =
  'https://developers.google.com/search/docs/fundamentals/seo-starter-guide';

/**
 * One finding for every page whose `value` another page has too. A declared
 * copy of another page is no duplicate.
 */
function duplicates(
  site: Site,
  value: (page: SitePage) => string | undefined,
  what: string,
) {
  const pages = indexable(site).filter((page) => !canonicalized(site, page));
  const count = new Map<string, number>();
  for (const page of pages) {
    const text = value(page);
    if (text) count.set(text, (count.get(text) ?? 0) + 1);
  }
  return pages.flatMap((page) => {
    const text = value(page);
    const others = text ? (count.get(text) ?? 1) - 1 : 0;
    if (!others) return [];
    const pagesText = others === 1 ? '1 other page' : `${others} other pages`;
    return [
      { page: page.path, message: `${what} "${text}" is also on ${pagesText}` },
    ];
  });
}

/** A rule that judges each indexable page by itself. */
const perPage = (
  id: string,
  docs: string,
  message: (page: SitePage, titleMaxLength: number) => string | undefined,
): Rule => ({
  id,
  severity: 'warning',
  docs,
  check: (site, config) =>
    indexable(site).flatMap((page) => {
      const text = message(page, config.titleMaxLength);
      return text ? [{ page: page.path, message: text }] : [];
    }),
});

export const headRules: Rule[] = [
  perPage('title-missing', TITLE, (page) =>
    page.title ? undefined : 'the page has no title',
  ),
  {
    id: 'title-duplicate',
    severity: 'warning',
    docs: TITLE,
    check: (site) => duplicates(site, (p) => p.title, 'the title'),
  },
  perPage('title-too-long', TITLE, ({ title }, max) =>
    title && title.length > max
      ? `the title has ${title.length} characters, more than ${max}`
      : undefined,
  ),
  perPage('description-missing', SNIPPET, (page) =>
    page.description ? undefined : 'the page has no meta description',
  ),
  {
    id: 'description-duplicate',
    severity: 'warning',
    docs: SNIPPET,
    check: (site) => duplicates(site, (p) => p.description, 'the description'),
  },
  perPage('h1-missing', STARTER, (page) =>
    page.h1Count === 0 ? 'the page has no h1' : undefined,
  ),
  perPage('h1-multiple', STARTER, ({ h1Count }) =>
    h1Count > 1 ? `the page has ${h1Count} h1 elements` : undefined,
  ),
  {
    id: 'og-url-mismatch',
    severity: 'warning',
    docs: 'https://ogp.me/#metadata',
    check: (site) =>
      indexable(site).flatMap((page) => {
        const { canonical } = page;
        const ogUrl = page.og['og:url'];
        if (!canonical || !ogUrl) return [];
        const own = ownPaths(site, page, canonical);
        const og = ownPaths(site, page, ogUrl);
        if (!own.length || !og.length || og.some((path) => own.includes(path)))
          return [];
        const message = `og:url is ${ogUrl} but the canonical is ${canonical}`;
        return [{ page: page.path, message }];
      }),
  },
];
