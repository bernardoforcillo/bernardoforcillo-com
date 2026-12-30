/** Completion: adding to a built page what it lacks and the build knows. */
import type { Site, SitePage } from '../core/site';
import { serializeJsonLd } from '../jsonld';
import type { JsonLdGraph } from '../types';
import { graphBlock } from './graph';
import { completable, headTags } from './head';
import { insertHead } from './html';
import type { Addition, CompleteOptions } from './types';

/**
 * `html` with the missing tags at the end of its head; `html` is undefined
 * when nothing is added. `page` is brought up to date with them.
 */
export function completePage(
  site: Site,
  page: SitePage,
  html: string,
  opts: CompleteOptions,
): { html?: string; added: Addition[]; notices: string[] } {
  if (!completable(site, page)) return { added: [], notices: [] };
  const head = headTags(site, page, opts);
  const { graph, added, notices } = graphBlock(site, page, opts);
  const tags = [...head.tags];
  const jsonLd = [...page.jsonLd];
  if (graph) {
    const value = {
      '@context': 'https://schema.org',
      '@graph': graph,
    } as JsonLdGraph;
    const raw = serializeJsonLd(value);
    tags.push(`<script type="application/ld+json">${raw}</script>`);
    jsonLd.push({ raw, value });
  }
  if (!tags.length) return { added: [], notices };

  const completed = insertHead(html, tags.join(''));
  if (completed === undefined)
    return {
      added: [],
      notices: [`nothing added to ${page.path}: no </head>`],
    };
  // A new `jsonLd` array: the graph read from the old one is cached by it.
  Object.assign(page, head.patch, graph && { jsonLd });
  return { html: completed, added: [...head.added, ...added], notices };
}

/** One line per page with what was added to it, then the total. */
export function formatAdded(added: Addition[]): string {
  const pages = new Map<string, Set<string>>();
  for (const { page, kind } of added)
    pages.set(page, (pages.get(page) ?? new Set()).add(kind));
  return [
    ...[...pages].map(
      ([page, kinds]) => `added ${[...kinds].join(', ')} to ${page}`,
    ),
    `${added.length} addition(s) on ${pages.size} page(s)`,
  ].join('\n');
}
