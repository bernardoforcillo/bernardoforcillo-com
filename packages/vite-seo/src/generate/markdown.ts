/** The markdown copy of each page. */
import { completable } from '../complete/head';
import type { MarkdownSource } from '../core/adapter';
import { markdownDocument } from '../core/markdown';
import { type Site, type SitePage, keyPolicy } from '../core/site';
import { decode } from '../manifest/hosts';
import { insideBuild, normalizePath } from '../manifest/path';

export type MarkdownCopy = {
  /** The path of the page. */
  path: string;
  /** The file in the build. */
  file: string;
  /** The whole document, frontmatter included. */
  body: string;
  source: 'adapter' | 'html';
};

/** The file of a page's copy: `/` is `index.md`, `/a/b/` is `a/b.md`. */
export const markdownFile = (path: string): string =>
  `${decode(path).replace(/^\/|\/$/g, '') || 'index'}.md`;

/** The file of the build that already is the page's copy, if there is one. */
export function markdownTwin(site: Site, path: string): string | undefined {
  const file = markdownFile(path);
  return [file, file.replace(/\.md$/, '/index.md')].find((f) =>
    site.files.has(f),
  );
}

const htmlCopy = (page: SitePage): MarkdownCopy => ({
  path: page.path,
  file: markdownFile(page.path),
  body: markdownDocument(
    {
      title: page.mainTitle ?? page.title ?? page.path,
      url: page.path,
      description: page.description,
    },
    page.mainMarkdown ?? '',
  ),
  source: 'html',
});

/**
 * The copies to write: those of the adapters and, with `fromHtml`, one made
 * from each other page that stands for itself in search. Files already in the
 * build are kept. A source that names its file needs no page: the routes of a
 * client-only site have none.
 */
export function markdownCopies(
  site: Site,
  sources: MarkdownSource[],
  opts: { fromHtml: boolean },
): { copies: MarkdownCopy[]; notices: string[] } {
  const notices: string[] = [];
  const supplied = new Map<string, MarkdownSource>();
  const candidates: MarkdownCopy[] = [];
  const pageless: string[] = [];
  for (const source of sources) {
    const path = normalizePath(
      decode(source.path),
      keyPolicy(site.trailingSlash),
    );
    const page = site.byPath.get(path);
    const first = supplied.get(path);
    const file = source.file ?? markdownFile(path);
    const reason = (page ? page.notFound : /^\/404\/?$/.test(path))
      ? 'the 404 page'
      : !page && !source.file
        ? 'not a page of the build'
        : !insideBuild(file)
          ? `its file "${file}" is outside the build`
          : first && `${first.from} already supplies it`;
    if (reason) {
      notices.push(
        `markdown source for ${source.path} from ${source.from} dropped: ${reason}`,
      );
      continue;
    }
    if (!page) pageless.push(path);
    supplied.set(path, source);
    candidates.push({
      path,
      file,
      body: source.body,
      source: 'adapter',
    });
  }
  if (pageless.length)
    notices.push(
      `${pageless.length} markdown source(s) written without a page in the build: ${pageless.sort().join(', ')}`,
    );

  if (opts.fromHtml) {
    const convertible = site.pages.filter(
      (page) => completable(site, page) && page.mainMarkdown?.trim(),
    );
    const own = convertible.filter((page) => !supplied.has(page.path));
    candidates.push(...own.map(htmlCopy));
    const replaced = convertible.length - own.length;
    if (replaced > 0)
      notices.push(
        `markdown of ${replaced} page(s) from adapters instead of the HTML`,
      );
  }

  const copies = new Map<string, MarkdownCopy>();
  for (const copy of candidates) {
    const twin = markdownTwin(site, copy.path);
    const other = copies.get(copy.file);
    if (twin) notices.push(`kept ${twin} already in the build`);
    else if (site.files.has(copy.file))
      notices.push(
        `markdown copy of ${copy.path} dropped: ${copy.file} is already in the build`,
      );
    else if (other)
      notices.push(
        `markdown copy of ${copy.path} dropped: ${copy.file} is that of ${other.path}`,
      );
    else copies.set(copy.file, copy);
  }
  return {
    copies: [...copies.values()].sort((a, b) => (a.path < b.path ? -1 : 1)),
    notices,
  };
}
