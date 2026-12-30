/** Reading a page's HTML, and finding what it is about in it. */
import { parseHTML } from 'linkedom';

/**
 * The parsed document, always with an `<html>` element: minified pages may
 * leave the tag out, and linkedom then makes any first element the root.
 */
export function parseDocument(html: string): { document: Document } {
  const { document } = parseHTML(html);
  if (document.documentElement?.localName === 'html') return { document };
  const body = html.replace(/<!doctype[^>]*>/i, '');
  return parseHTML(`<!doctype html><html>${body}</html>`);
}

/** What holds no main content. */
const CHROME = 'template, svg, nav, header, footer, aside';

/** The length of the text of the paragraphs directly in `block`. */
const density = (block: Element) =>
  [...block.children]
    .filter((child) => child.localName === 'p')
    .map((p) => (p.textContent ?? '').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(' ').length;

/**
 * The elements that hold the main content: the first `main`, else the
 * top-level articles (a listing is its cards), else the `div` or `section`
 * with the most text in paragraphs of its own, else the body.
 */
export function mainContent(document: Document): Element[] {
  const all = (selector: string, outside = 'template, svg') =>
    [...document.querySelectorAll(selector)].filter(
      (el) => !el.closest(outside),
    );
  const [main] = all('main');
  if (main) return [main];
  // A nested article is already in its parent's text.
  const articles = all('article').filter(
    (el) => !el.parentElement?.closest('article'),
  );
  if (articles.length) return articles;
  let densest: Element | undefined;
  let most = 0;
  for (const block of all('div, section', CHROME)) {
    const score = density(block);
    if (score > most) {
      densest = block;
      most = score;
    }
  }
  // Not `document.body`: linkedom makes one up when the tag is omitted.
  return [densest ?? all('body')[0] ?? document.documentElement];
}
