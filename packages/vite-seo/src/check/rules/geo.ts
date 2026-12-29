/** Readiness for AI search: markdown, substance, dates, authors, crawlers. */
import { isAllowed } from '../../core/robots';
import type { Site, SitePage } from '../../core/site';
import { ARTICLE_TYPES } from '../rich-results';
import type { ResolvedConfig, Rule } from '../types';
import { present, readGraph } from './nodes';
import { ownPaths } from './resolve';
import { indexable } from './subjects';

const DATES =
  'https://developers.google.com/search/docs/appearance/publication-dates';
const ARTICLE =
  'https://developers.google.com/search/docs/appearance/structured-data/article';

/** The crawlers that fetch pages to answer a search, not to train. */
export const AI_SEARCH_AGENTS = [
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Claude-SearchBot',
  'Claude-User',
];

/** A rule that judges each indexable page by itself. */
const perPage = (
  id: string,
  docs: string,
  message: (
    page: SitePage,
    site: Site,
    config: ResolvedConfig,
  ) => string | undefined,
): Rule => ({
  id,
  severity: 'warning',
  docs,
  check: (site, config) =>
    indexable(site).flatMap((page) => {
      const text = message(page, site, config);
      return text ? [{ page: page.path, message: text }] : [];
    }),
});

/** The Article nodes the page is about. */
const articles = (page: SitePage) =>
  readGraph(page).nodes.filter(
    (node) => node.primary && node.types.some((t) => ARTICLE_TYPES.includes(t)),
  );

export const geoRules: Rule[] = [
  perPage('markdown-missing', 'https://llmstxt.org/', (page, site) => {
    // The head's link, else the alternate the manifest serves in a header.
    const href = page.markdownAlternate ?? page.markdown;
    if (!href) return 'the page has no markdown alternate';
    const isFile = ownPaths(site, page, href).some((path) =>
      site.files.has(path.slice(1)),
    );
    return isFile
      ? undefined
      : `the markdown alternate ${href} is not a file of the build`;
  }),
  perPage(
    'thin-content',
    'https://developers.google.com/search/docs/fundamentals/creating-helpful-content',
    ({ wordCount }, _, { thinWords }) =>
      wordCount < thinWords
        ? `the page has ${wordCount} words, fewer than ${thinWords}`
        : undefined,
  ),
  perPage('article-no-date', DATES, (page) => {
    if (page.og['article:published_time'] || page.datetime) return undefined;
    const undated = articles(page).some(
      ({ props }) =>
        !present(props.datePublished) && !present(props.dateModified),
    );
    return undated ? 'the article has no publication date' : undefined;
  }),
  perPage('article-no-author', ARTICLE, (page) =>
    articles(page).some(({ props }) => !present(props.author))
      ? 'the article has no author'
      : undefined,
  ),
  {
    id: 'robots-blocks-ai-search',
    severity: 'warning',
    docs: 'https://platform.openai.com/docs/bots',
    check: ({ robots }) =>
      robots &&
      AI_SEARCH_AGENTS.every((agent) => !isAllowed(robots, agent, '/'))
        ? [{ message: 'robots.txt disallows every AI search crawler' }]
        : [],
  },
];
