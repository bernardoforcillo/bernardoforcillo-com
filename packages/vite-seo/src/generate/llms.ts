/** `llms.txt` and `llms-full.txt`: https://llmstxt.org/ */
import { ignored } from '../check/rules/subjects';
import { completable } from '../complete/head';
import { stripSiteName } from '../complete/html';
import { llmsFullToTxt, llmsToTxt } from '../core/llms';
import { splitFrontmatter } from '../core/markdown';
import {
  type Site,
  type SitePage,
  ownPath,
  pageAt,
  pageUrl,
} from '../core/site';
import { underBase } from '../manifest/path';
import type { MetadataRoute } from '../types';
import { type MarkdownCopy, markdownTwin } from './markdown';

type Section = { title: string; pages: SitePage[] };

/** On one line, as a heading or a list item must be. */
const line = (text: string) => text.replace(/\s+/g, ' ').trim();

/** The pages but the home, by their first path segment. */
function sectionsOf(
  site: Site,
  pages: SitePage[],
  titleOf: (page: SitePage) => string,
): Section[] {
  const groups = new Map<string, SitePage[]>();
  for (const page of pages) {
    const segment = page.path.split('/')[1];
    if (!segment) continue;
    const group = groups.get(segment);
    if (group) group.push(page);
    else groups.set(segment, [page]);
  }
  const sections: Section[] = [];
  const single: SitePage[] = [];
  for (const [segment, group] of [...groups].sort(([a], [b]) =>
    a < b ? -1 : 1,
  )) {
    const own =
      site.byPath.get(`/${segment}`) ?? site.byPath.get(`/${segment}/`);
    if (group.length === 1 && group[0] === own) {
      single.push(...group);
      continue;
    }
    const title = own?.title
      ? titleOf(own)
      : segment.charAt(0).toUpperCase() + segment.slice(1);
    sections.push({ title, pages: group });
  }
  if (single.length) sections.push({ title: 'Pages', pages: single });
  return sections;
}

/** `source` without the links to pages that are not to be listed. */
function filterSource(
  site: Site,
  source: MetadataRoute.Llms,
  copyFile: (page: SitePage) => string | undefined,
  exclude: string[],
): MetadataRoute.Llms {
  const byCopy = new Map<string, SitePage>(
    site.pages.flatMap((page) => {
      const file = copyFile(page);
      return file ? [[`/${file}`, page] as const] : [];
    }),
  );
  // Written from the root of the site, as the URLs of the content are.
  const rebase = (url: string) =>
    /^\/(?!\/)/.test(url) && underBase(url, site.base) === undefined
      ? site.base + url
      : url;
  const listed = (url: string) => {
    const path = ownPath(site, url, '/');
    if (path === undefined) return true;
    const page = pageAt(site, path) ?? byCopy.get(path);
    if (page?.notFound || page?.robots.noindex) return false;
    return !ignored(page?.path ?? path, exclude);
  };
  return {
    ...source,
    sections: source.sections
      .map((section) => ({
        ...section,
        links: section.links
          .map((link) => ({ ...link, url: rebase(link.url) }))
          .filter((link) => listed(link.url)),
      }))
      .filter((section) => section.links.length > 0),
  };
}

/** The files to write, as name → body. `source` is what `llms.ts` returned. */
export function llmsOutputs(
  site: Site,
  copies: MarkdownCopy[],
  opts: { exclude: string[]; source?: MetadataRoute.Llms; siteName?: string },
): Map<string, string> {
  const { exclude, source, siteName } = opts;
  const byPath = new Map(copies.map((copy) => [copy.path, copy]));
  const copyFile = (page: SitePage) =>
    byPath.get(page.path)?.file ?? markdownTwin(site, page.path);
  const titleOf = (page: SitePage) =>
    page.title ? line(stripSiteName(page.title, siteName)) : page.path;

  const pages = site.pages.filter(
    (page) => completable(site, page) && !ignored(page.path, exclude),
  );
  const sections = sectionsOf(site, pages, titleOf);
  const home = site.byPath.get('/');

  const llms: MetadataRoute.Llms = source
    ? filterSource(site, source, copyFile, exclude)
    : {
        title: line(siteName ?? home?.title ?? new URL(site.origin).host),
        ...(home?.description && { summary: line(home.description) }),
        sections: sections.map((section) => ({
          title: section.title,
          links: section.pages.map((page) => {
            const file = copyFile(page);
            return {
              title: titleOf(page),
              url: pageUrl(site, file ? `/${file}` : page.path),
              ...(page.description && { notes: line(page.description) }),
            };
          }),
        })),
      };
  const out = new Map([['llms.txt', llmsToTxt(llms, site.origin)]]);

  const entryOf = (copy: MarkdownCopy, fallback: string) => {
    const { front, body } = splitFrontmatter(copy.body);
    const title = front.title ? String(front.title) : fallback;
    return { title, url: pageUrl(site, copy.path), body };
  };
  const entries = [
    ...pages.filter((page) => page === home),
    ...sections.flatMap((section) => section.pages),
  ].flatMap((page) => {
    const copy = byPath.get(page.path);
    return copy ? entryOf(copy, titleOf(page)) : [];
  });
  // Content without a page, as on a client-only site.
  for (const copy of copies)
    if (!site.byPath.has(copy.path) && !ignored(copy.path, exclude))
      entries.push(entryOf(copy, copy.path));
  if (entries.length) out.set('llms-full.txt', llmsFullToTxt(entries));
  return out;
}
