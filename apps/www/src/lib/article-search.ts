type Article = {
  title: string;
  description: string;
  tags: readonly string[];
  content: string;
};

const SNIPPET_LENGTH = 170;

export const searchTerms = (query: string) =>
  query.toLowerCase().trim().split(/\s+/).filter(Boolean);

const hasAll = (text: string, terms: readonly string[]) => {
  const lower = text.toLowerCase();
  return terms.every((term) => lower.includes(term));
};

/** The articles with every term; those with all of them in the title first. */
export const searchArticles = <T extends Article>(
  articles: readonly T[],
  terms: readonly string[],
) => {
  const found = articles.filter((article) =>
    hasAll(
      [
        article.title,
        article.description,
        ...article.tags,
        article.content,
      ].join(' '),
      terms,
    ),
  );
  const inTitle = (article: T) => hasAll(article.title, terms);
  return [
    ...found.filter(inTitle),
    ...found.filter((article) => !inTitle(article)),
  ];
};

/** The sentences of a markdown body, without its code, tables and markup. */
const plainText = (markdown: string) =>
  markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\s*\|.*$/gm, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*`]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * The line shown under a result: its description, or the passage of the text
 * with the first term that neither the title nor the description has.
 */
export const searchSnippet = (article: Article, terms: readonly string[]) => {
  const shown = `${article.title} ${article.description}`.toLowerCase();
  const missing = terms.find((term) => !shown.includes(term));
  if (!missing) return article.description;
  const text = plainText(article.content);
  const at = text.toLowerCase().indexOf(missing);
  if (at < 0) return article.description;
  const from = at < 60 ? 0 : text.indexOf(' ', at - 60) + 1;
  const to = text.indexOf(' ', from + SNIPPET_LENGTH);
  return `${from > 0 ? '…\u00a0' : ''}${text.slice(from, to < 0 ? undefined : to)}${to < 0 ? '' : '\u00a0…'}`;
};

/** Splits a text at the terms: every odd part is a match. */
export const splitAtTerms = (text: string, terms: readonly string[]) => {
  if (terms.length === 0) return [text];
  const pattern = [...terms]
    .sort((a, b) => b.length - a.length)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    .join('|');
  return text.split(new RegExp(`(${pattern})`, 'gi'));
};
