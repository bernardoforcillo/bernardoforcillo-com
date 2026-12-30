/** The crawlers `robots.txt` speaks to, by what they fetch pages for. */
export type CrawlerCategory = 'search' | 'aiSearch' | 'aiTraining';

export type Crawler = {
  /** The product token of its user agent. */
  agent: string;
  category: CrawlerCategory;
  owner: string;
  /** Where the owner documents it. */
  source: string;
};

/** The day the list was last checked against its sources. */
export const CRAWLERS_VERSION = '2026-12-29';

const OPENAI = 'https://platform.openai.com/docs/bots';
const ANTHROPIC = 'https://support.claude.com/en/articles/8896518';
const APPLE = 'https://support.apple.com/en-us/119829';

export const CRAWLERS: readonly Crawler[] = [
  {
    agent: 'Googlebot',
    category: 'search',
    owner: 'Google',
    source:
      'https://developers.google.com/search/docs/crawling-indexing/googlebot',
  },
  {
    agent: 'Bingbot',
    category: 'search',
    owner: 'Microsoft',
    source:
      'https://www.bing.com/webmasters/help/which-crawlers-does-bing-use-8c184ec0',
  },
  {
    agent: 'DuckDuckBot',
    category: 'search',
    owner: 'DuckDuckGo',
    source: 'https://duckduckgo.com/duckduckgo-help-pages/results/duckduckbot',
  },
  { agent: 'Applebot', category: 'search', owner: 'Apple', source: APPLE },
  {
    agent: 'OAI-SearchBot',
    category: 'aiSearch',
    owner: 'OpenAI',
    source: OPENAI,
  },
  {
    agent: 'ChatGPT-User',
    category: 'aiSearch',
    owner: 'OpenAI',
    source: OPENAI,
  },
  {
    agent: 'PerplexityBot',
    category: 'aiSearch',
    owner: 'Perplexity',
    source: 'https://docs.perplexity.ai/guides/bots',
  },
  {
    agent: 'Claude-SearchBot',
    category: 'aiSearch',
    owner: 'Anthropic',
    source: ANTHROPIC,
  },
  {
    agent: 'Claude-User',
    category: 'aiSearch',
    owner: 'Anthropic',
    source: ANTHROPIC,
  },
  { agent: 'GPTBot', category: 'aiTraining', owner: 'OpenAI', source: OPENAI },
  {
    agent: 'Google-Extended',
    category: 'aiTraining',
    owner: 'Google',
    source:
      'https://developers.google.com/search/docs/crawling-indexing/google-common-crawlers',
  },
  {
    agent: 'ClaudeBot',
    category: 'aiTraining',
    owner: 'Anthropic',
    source: ANTHROPIC,
  },
  {
    agent: 'CCBot',
    category: 'aiTraining',
    owner: 'Common Crawl',
    source: 'https://commoncrawl.org/ccbot',
  },
  {
    agent: 'Applebot-Extended',
    category: 'aiTraining',
    owner: 'Apple',
    source: APPLE,
  },
  {
    agent: 'meta-externalagent',
    category: 'aiTraining',
    owner: 'Meta',
    source:
      'https://developers.facebook.com/docs/sharing/webmasters/web-crawlers',
  },
];

/** The user agents of a category, in the order of the list. */
export const agentsOf = (category: CrawlerCategory): string[] =>
  CRAWLERS.filter((crawler) => crawler.category === category).map(
    ({ agent }) => agent,
  );
