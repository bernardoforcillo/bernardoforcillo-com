/** HTML to markdown, and markdown documents with frontmatter. */
import TurndownService from 'turndown';
import { parse, stringify } from 'yaml';
import { mainContent, parseDocument } from './main';

const DROPPED =
  'head, title, nav, header, footer, aside, script, style, noscript, svg, template';
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;

function collapse(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** The page the links are relative to, and the site root-relative ones are on. */
type Base = { url: string; siteUrl?: string };

function resolveUrl(href: string, base: Base): string {
  const value = href.trim();
  if (
    value === '' ||
    value.startsWith('#') ||
    value.startsWith('//') ||
    SCHEME.test(value)
  )
    return href;
  if (value.startsWith('/')) {
    if (!base.siteUrl) return href;
    try {
      return new URL(value, base.siteUrl).href;
    } catch {
      return href;
    }
  }
  const baseIsAbsolute = SCHEME.test(base.url);
  try {
    const routeUrl = new URL(
      base.url,
      base.siteUrl ?? 'http://prerender.invalid',
    );
    const resolved = new URL(value, routeUrl);
    if (baseIsAbsolute || base.siteUrl) return resolved.href;
    return resolved.pathname + resolved.search + resolved.hash;
  } catch {
    return href;
  }
}

function tableRows(table: Element): Element[] {
  const rows: Element[] = [];
  for (const child of Array.from(table.children)) {
    const tag = child.tagName.toLowerCase();
    if (tag === 'tr') rows.push(child);
    else if (tag === 'thead' || tag === 'tbody' || tag === 'tfoot') {
      for (const tr of Array.from(child.children))
        if (tr.tagName.toLowerCase() === 'tr') rows.push(tr);
    }
  }
  return rows;
}

function createService(): TurndownService {
  const service = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    bulletListMarker: '-',
  });
  // Hand-written GFM tables (turndown-plugin-gfm has been unmaintained since 2019 and also adds
  // strikethrough/task lists that are not needed here): the first row acts as the header.
  service.addRule('gfmTable', {
    filter: 'table',
    replacement: (_content, node) => {
      const rows = tableRows(node as unknown as Element).map((tr) =>
        Array.from(tr.children)
          .filter((c) => /^(td|th)$/i.test(c.tagName))
          .map((c) =>
            service
              .turndown(c.innerHTML)
              .replace(/\s*\n+\s*/g, ' ')
              .replace(/\|/g, '\\|')
              .trim(),
          ),
      );
      const width = Math.max(0, ...rows.map((r) => r.length));
      if (rows.length === 0 || width === 0) return '';
      const line = (r: string[]) =>
        `| ${Array.from({ length: width }, (_, i) => r[i] ?? '').join(' | ')} |`;
      const [head, ...body] = rows;
      return `\n\n${[line(head!), line(Array.from({ length: width }, () => '---')), ...body.map(line)].join('\n')}\n\n`;
    },
  });
  // The cells are already handled by the table rule.
  service.addRule('tableParts', {
    filter: ['thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption'],
    replacement: (content) => content,
  });
  return service;
}

let service: TurndownService | undefined;

/**
 * The elements as one markdown text, titled by their first `h1`. Page chrome
 * in them is REMOVED from the document: read everything else from it before.
 */
export function elementsToMarkdown(
  elements: Element[],
  base: Base,
): { title?: string; markdown: string } {
  let title: string | undefined;
  const parts: string[] = [];
  for (const element of elements) {
    // The element itself must not disappear (e.g. a <main> inside <header>): only the descendants are discarded.
    for (const el of [...element.querySelectorAll(DROPPED)]) el.remove();
    title ??=
      collapse(element.querySelector('h1')?.textContent ?? '') || undefined;
    for (const [selector, name] of [
      ['a[href]', 'href'],
      ['img[src]', 'src'],
    ] as const)
      for (const el of element.querySelectorAll(selector))
        el.setAttribute(name, resolveUrl(el.getAttribute(name) ?? '', base));
    service ??= createService();
    parts.push(service.turndown(element.innerHTML).trim());
  }
  const markdown = parts.filter(Boolean).join('\n\n');
  return title === undefined ? { markdown } : { title, markdown };
}

export function htmlToMarkdown(
  html: string,
  base: Base,
): { title?: string; markdown: string } {
  if (html.trim() === '') return { markdown: '' };
  return elementsToMarkdown(mainContent(parseDocument(html).document), base);
}

/** A markdown file: `front` as YAML frontmatter, then `body` as it is. */
export function markdownDocument(
  front: { title: string; url: string; description?: string; date?: string },
  body: string,
): string {
  const { title, url, description, date } = front;
  const fields = {
    title,
    url,
    ...(description && { description }),
    ...(date && { date }),
  };
  return `---\n${stringify(fields, { lineWidth: 0 })}---\n\n${body}`;
}

/** The YAML block that opens a file, and the blank line after it. */
const FRONTMATTER =
  /^\uFEFF?---[ \t]*\r?\n(?:([\s\S]*?)\r?\n)??---[ \t]*(?:\r?\n|$)(?:\r?\n)?/;

/** The reverse of `markdownDocument`. A text without frontmatter is all body. */
export function splitFrontmatter(document: string): {
  front: Record<string, unknown>;
  body: string;
} {
  const match = FRONTMATTER.exec(document);
  if (match) {
    let front: unknown;
    try {
      front = parse(match[1] ?? '') ?? {};
    } catch {
      // Not YAML: the text only opens with a rule.
    }
    if (typeof front === 'object' && !Array.isArray(front))
      return {
        front: front as Record<string, unknown>,
        body: document.slice(match[0].length),
      };
  }
  return { front: {}, body: document };
}
