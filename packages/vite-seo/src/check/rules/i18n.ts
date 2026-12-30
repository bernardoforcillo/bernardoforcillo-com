/** `<link rel=alternate hreflang>`. */
import { type Site, type SitePage, pageAt } from '../../core/site';
import type { Rule, Severity } from '../types';
import { ownPaths } from './resolve';
import { indexable, redirects } from './subjects';

const DOCS =
  'https://developers.google.com/search/docs/specialty/international/localized-versions';

const BCP47 = /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/i;
const isDefault = (lang: string) => lang.toLowerCase() === 'x-default';

/** A rule that reports each of the messages of an indexable page. */
const rule = (
  id: string,
  severity: Severity,
  messages: (page: SitePage, site: Site) => string[],
): Rule => ({
  id,
  severity,
  docs: DOCS,
  check: (site) =>
    indexable(site).flatMap((page) =>
      [...new Set(messages(page, site))].map((message) => ({
        page: page.path,
        message,
      })),
    ),
});

/** The pages of the build that `page` names as its alternates. */
const alternates = (site: Site, page: SitePage): SitePage[] =>
  page.hreflang.flatMap(({ href }) => {
    const found = ownPaths(site, page, href)
      .map((path) => pageAt(site, path))
      .find((other) => other !== undefined);
    return found && !found.notFound ? [found] : [];
  });

export const i18nRules: Rule[] = [
  rule('hreflang-invalid', 'error', (page) =>
    page.hreflang
      .filter(({ lang }) => !isDefault(lang) && !BCP47.test(lang))
      .map(({ lang }) => `invalid hreflang code "${lang}"`),
  ),
  {
    id: 'hreflang-no-return',
    severity: 'error',
    docs: DOCS,
    check: (site) => {
      const of = new Map<SitePage, SitePage[]>();
      const cached = (page: SitePage) => {
        let found = of.get(page);
        if (!found) {
          found = alternates(site, page);
          of.set(page, found);
        }
        return found;
      };
      return indexable(site).flatMap((page) =>
        [...new Set(cached(page))]
          .filter(
            (other) =>
              other !== page &&
              // A noindexed redirect, as an x-default to the locale picker,
              // has nothing to link back from.
              !(other.robots.noindex && redirects(site, other)) &&
              !cached(other).includes(page),
          )
          .map((other) => ({
            page: page.path,
            message: `the alternate ${other.path} does not link back`,
          })),
      );
    },
  },
  rule('hreflang-no-x-default', 'warning', (page) => {
    const langs = new Set(page.hreflang.map((h) => h.lang.toLowerCase()));
    return !langs.has('x-default') && langs.size >= 2
      ? ['the page declares several languages and no x-default']
      : [];
  }),
];
