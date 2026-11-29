import { createSlugger } from '../../content/slug';

export type DefinedTerm = { term: string; definition: string; anchor: string };

/** Sections that are not definitions, even when they hold `###` headings. */
const NOT_TERMS =
  /^(?:Frequently asked questions|FAQ|References|Read next|Why I am writing this|Sources)$/i;

const toPlainText = (markdown: string) =>
  markdown
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * The terms a glossary page defines: every `###` heading outside the FAQ,
 * references and other closing sections, with the first paragraph under it
 * as the definition. Anchors are assigned over all `##`–`####` headings in
 * document order, exactly as `remarkHeadingIds` assigns ids on the page.
 * Fenced code is skipped so a `#` inside a code block is not a heading.
 */
export const extractDefinedTerms = (markdown: string): DefinedTerm[] => {
  const slug = createSlugger();
  const terms: DefinedTerm[] = [];
  let section = '';
  let inFence = false;
  let current: { term: string; anchor: string; lines: string[] } | null = null;

  const close = () => {
    if (current) {
      // The first paragraph: lines up to a blank line or a code fence.
      const lines = current.lines.slice(
        current.lines.findIndex((l) => l.trim() !== ''),
      );
      const end = lines.findIndex(
        (l) => l.trim() === '' || /^\s*(```|~~~)/.test(l),
      );
      const firstParagraph = (end === -1 ? lines : lines.slice(0, end)).join(
        '\n',
      );
      const definition = toPlainText(firstParagraph);
      if (definition) {
        terms.push({ term: current.term, definition, anchor: current.anchor });
      }
      current = null;
    }
  };

  for (const line of markdown.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      current?.lines.push(line);
      continue;
    }
    const heading = inFence ? null : /^(#{2,4})\s+(.+?)\s*#*\s*$/.exec(line);
    if (!heading) {
      current?.lines.push(line);
      continue;
    }
    close();
    const depth = heading[1].length;
    const text = toPlainText(heading[2]);
    const anchor = slug(text);
    if (depth === 2) {
      section = text;
    } else if (depth === 3 && !NOT_TERMS.test(section)) {
      current = { term: text, anchor, lines: [] };
    }
  }
  close();
  return terms;
};
