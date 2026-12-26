import { parseHTML } from 'linkedom';

export type HtmlFacts = {
  /** The `href` of `<link rel=canonical>`, as written. */
  canonical?: string;
  noindex: boolean;
  title?: string;
  description?: string;
};

/** What a prerendered page declares about itself. */
export function scanHtml(html: string): HtmlFacts {
  const { document } = parseHTML(html);
  // What is inside <template> or <svg> is not the page's.
  const all = (selector: string): Element[] =>
    [...document.querySelectorAll(selector)].filter(
      (el) => !el.closest('template, svg'),
    );
  const attr = (el: Element, name: string) => el.getAttribute(name)?.trim();

  const facts: HtmlFacts = { noindex: false };
  const title = all('title')[0]?.textContent?.trim();
  if (title) facts.title = title;
  for (const meta of all('meta')) {
    const name = attr(meta, 'name')?.toLowerCase();
    const content = attr(meta, 'content');
    if (!content) continue;
    if (name === 'description') facts.description ??= content;
    if (name === 'robots') {
      const rules = content.toLowerCase().split(/[\s,]+/);
      if (rules.includes('noindex') || rules.includes('none'))
        facts.noindex = true;
    }
  }
  for (const link of all('link')) {
    const href = attr(link, 'href');
    if (attr(link, 'rel')?.toLowerCase() === 'canonical' && href) {
      facts.canonical = href;
      break;
    }
  }
  return facts;
}
