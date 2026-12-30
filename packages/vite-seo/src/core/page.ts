import { mainContent, parseDocument } from './main';
import { elementsToMarkdown } from './markdown';

export type JsonLdBlock = { raw: string; value?: unknown; error?: string };
export type PageLink = { href: string; rel?: string; text: string };
export type Page = {
  title?: string;
  description?: string;
  robots: { noindex: boolean; nofollow: boolean };
  /** The `href` of `<link rel=canonical>`, as written. */
  canonical?: string;
  /** `<html lang>`. */
  lang?: string;
  /** `<link rel=alternate hreflang>`. */
  hreflang: { lang: string; href: string }[];
  /** The `href` of `<link rel=alternate type=text/markdown>`. */
  markdownAlternate?: string;
  /** `og:*` and `article:*` meta, by property. */
  og: Record<string, string>;
  h1Count: number;
  /** The URL of `<meta http-equiv=refresh>`, as written. */
  refresh?: string;
  /** `<base href>`, which relative links are resolved against. */
  base?: string;
  /** `<a href>` outside template and svg. */
  links: PageLink[];
  /** `<script type=application/ld+json>`. */
  jsonLd: JsonLdBlock[];
  /** The text of the main content (`mainContent`), without page chrome. */
  mainText: string;
  /** The first `<time datetime>` of the main text: a visible date. */
  datetime?: string;
  /** Words of `mainText`; two CJK characters make a word. */
  wordCount: number;
  /** The main content as markdown. Only with `ScanOptions.markdown`. */
  mainMarkdown?: string;
  /** The first `h1` of the main content. Only with `ScanOptions.markdown`. */
  mainTitle?: string;
};

export type ScanOptions = {
  /** Also convert the main content: the page's URL and its site's. */
  markdown?: { url: string; siteUrl: string };
};

/** What never counts as the text of a page. */
const SKIPPED = new Set(
  'head title script style noscript nav header footer template svg'.split(' '),
);

/** Elements whose edges separate words, even without whitespace between tags. */
const BLOCKS = new Set(
  (
    'address article aside blockquote body br caption dd details dialog div ' +
    'dl dt fieldset figcaption figure form h1 h2 h3 h4 h5 h6 hr html li main ' +
    'ol p pre section summary table tbody td tfoot th thead tr ul'
  ).split(' '),
);

const CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/gu;

/** Scripts written without spaces between words. */
const SPACELESS =
  /[\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]+/gu;

let segmenter: Intl.Segmenter | undefined;

/** The words of a run of a script written without spaces. */
function spacelessWords(run: string): number {
  segmenter ??= new Intl.Segmenter(undefined, { granularity: 'word' });
  let words = 0;
  for (const segment of segmenter.segment(run)) if (segment.isWordLike) words++;
  return words;
}

const collapse = (text: string) => text.replace(/\s+/g, ' ').trim();

function textOf(node: Node): string {
  if (node.nodeType === 3) return node.textContent ?? '';
  // Elements, the document and fragments have text; comments do not.
  if (![1, 9, 11].includes(node.nodeType)) return '';
  const name = (node as Element).localName;
  if (name && SKIPPED.has(name)) return ' ';
  const text = [...node.childNodes].map(textOf).join('');
  return name && BLOCKS.has(name) ? ` ${text} ` : text;
}

function countWords(text: string): number {
  let spaceless = 0;
  const rest = text.replace(SPACELESS, (run) => {
    spaceless += spacelessWords(run);
    return ' ';
  });
  const cjk = rest.match(CJK)?.length ?? 0;
  let words = rest.replace(CJK, ' ').split(/\s+/).filter(Boolean);
  // What is left of CJK text is mostly its punctuation, which is no word.
  if (cjk) words = words.filter((word) => /[\p{L}\p{N}]/u.test(word));
  return words.length + Math.round(cjk / 2) + spaceless;
}

function jsonLdBlock(raw: string): JsonLdBlock {
  try {
    return { raw, value: JSON.parse(raw) };
  } catch (err) {
    return { raw, error: (err as Error).message };
  }
}

/** What a prerendered page declares about itself, and what it says. */
export function scanPage(html: string, opts: ScanOptions = {}): Page {
  const { document } = parseDocument(html);
  // What is inside <template> or <svg> is not the page's.
  const all = (selector: string): Element[] =>
    [...document.querySelectorAll(selector)].filter(
      (el) => !el.closest('template, svg'),
    );
  const attr = (el: Element, name: string) => el.getAttribute(name)?.trim();

  const page: Page = {
    robots: { noindex: false, nofollow: false },
    hreflang: [],
    og: {},
    h1Count: all('h1').length,
    links: [],
    jsonLd: [],
    mainText: '',
    wordCount: 0,
  };

  const root = all('html')[0];
  const lang = root && attr(root, 'lang');
  if (lang) page.lang = lang;

  const title = all('title')[0]?.textContent?.trim();
  if (title) page.title = title;

  for (const meta of all('meta')) {
    const content = attr(meta, 'content');
    if (!content) continue;
    const name = attr(meta, 'name')?.toLowerCase();
    if (name === 'description') page.description ??= content;
    if (name === 'robots' || name === 'googlebot') {
      const rules = content.toLowerCase().split(/[\s,]+/);
      const none = rules.includes('none');
      if (none || rules.includes('noindex')) page.robots.noindex = true;
      if (none || rules.includes('nofollow')) page.robots.nofollow = true;
    }
    if (
      attr(meta, 'http-equiv')?.toLowerCase() === 'refresh' &&
      !meta.closest('noscript')
    ) {
      const url = /url\s*=\s*['"]?([^'"]*)/i.exec(content)?.[1]?.trim();
      if (url) page.refresh ??= url;
    }
    // Often written with `name`, which readers of Open Graph accept too.
    const property = (attr(meta, 'property') || name)?.toLowerCase();
    if (property && /^(og|article):/.test(property))
      page.og[property] ??= content;
  }

  for (const link of all('link')) {
    const href = attr(link, 'href');
    if (!href) continue;
    const rel = attr(link, 'rel')?.toLowerCase();
    if (rel === 'canonical') page.canonical ??= href;
    if (rel !== 'alternate') continue;
    const hreflang = attr(link, 'hreflang');
    if (hreflang) page.hreflang.push({ lang: hreflang, href });
    if (attr(link, 'type')?.toLowerCase() === 'text/markdown')
      page.markdownAlternate ??= href;
  }

  const base = all('base[href]')[0];
  if (base) page.base = attr(base, 'href');

  for (const a of all('a[href]')) {
    const link: PageLink = {
      href: attr(a, 'href') ?? '',
      text: collapse(textOf(a)),
    };
    const rel = attr(a, 'rel');
    if (rel) link.rel = rel;
    page.links.push(link);
  }

  for (const script of all('script')) {
    if (attr(script, 'type')?.toLowerCase() === 'application/ld+json')
      page.jsonLd.push(jsonLdBlock(script.textContent ?? ''));
  }

  const content = mainContent(document);
  page.mainText = collapse(content.map(textOf).join(' '));
  page.wordCount = countWords(page.mainText);
  const time = content
    .flatMap((el) => [...el.querySelectorAll('time[datetime]')])
    .find((el) => !el.closest('template, svg'));
  const datetime = time && attr(time, 'datetime');
  if (datetime) page.datetime = datetime;

  if (opts.markdown) {
    let { url, siteUrl } = opts.markdown;
    if (page.base && URL.canParse(url, siteUrl)) {
      const from = new URL(url, siteUrl);
      if (URL.canParse(page.base, from)) url = new URL(page.base, from).href;
    }
    // Last: the conversion takes the page chrome out of the document.
    const { title, markdown } = elementsToMarkdown(content, { url, siteUrl });
    page.mainMarkdown = markdown;
    if (title) page.mainTitle = title;
  }
  return page;
}
