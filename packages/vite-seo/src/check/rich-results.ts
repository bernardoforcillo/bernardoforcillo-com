/** What Google's rich result pages ask of a type. */

export const ARTICLE_TYPES = [
  'Article',
  'NewsArticle',
  'BlogPosting',
  'TechArticle',
  'ScholarlyArticle',
  'Report',
];

export const PAGE_TYPES = [
  'WebPage',
  'AboutPage',
  'CollectionPage',
  'ContactPage',
  'FAQPage',
  'ItemPage',
  'ProfilePage',
  'SearchResultsPage',
];

export type RichResult = {
  required: string[];
  /** `a|b` is one of `a` and `b`. */
  recommended: string[];
  docs: string;
};

const DOCS =
  'https://developers.google.com/search/docs/appearance/structured-data';

const article: RichResult = {
  required: [],
  recommended: ['headline', 'image', 'datePublished', 'dateModified', 'author'],
  docs: `${DOCS}/article`,
};

export const RICH_RESULTS: Record<string, RichResult> = {
  ...Object.fromEntries(ARTICLE_TYPES.map((type) => [type, article])),
  Product: {
    required: ['name', 'offers|review|aggregateRating'],
    recommended: [],
    docs: `${DOCS}/product`,
  },
  FAQPage: {
    required: ['mainEntity'],
    recommended: [],
    docs: `${DOCS}/faqpage`,
  },
  BreadcrumbList: {
    required: ['itemListElement'],
    recommended: [],
    docs: `${DOCS}/breadcrumb`,
  },
};
