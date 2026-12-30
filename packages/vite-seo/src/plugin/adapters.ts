/** What the pipeline learns from the content and from the user's adapters. */
import type { AdapterData, MarkdownSource } from '../core/adapter';
import { isLastmod } from '../manifest/collect';
import { decode } from '../manifest/hosts';
import { normalizePath } from '../manifest/path';
import type { ContentEntry } from '../types';

/**
 * The built-in adapter. `markdown` is the `.md` files by name; `entries` are
 * those of the content folder and the prerendered pages.
 */
export function contentAdapterData(
  markdown: Map<string, { path: string; body: string }>,
  entries: ContentEntry[],
): AdapterData {
  return {
    markdown: [...markdown].map(([file, { path, body }]) => ({
      path,
      body,
      file,
      from: 'content',
    })),
    lastmod: Object.fromEntries(
      entries.flatMap(({ url, date, updated }) => {
        const last = updated ?? date;
        return last === undefined ? [] : [[url, last]];
      }),
    ),
  };
}

/**
 * The data of all adapters, in their order. The first one wins a date; which
 * markdown wins a page is decided, and reported, when the copies are made.
 */
export function mergeAdapters(data: { name: string; data: AdapterData }[]): {
  sources: MarkdownSource[];
  lastmod: Record<string, string>;
} {
  const lastmod = new Map<string, string>();
  for (const { name, data: own } of data)
    for (const [path, date] of Object.entries(own.lastmod ?? {})) {
      if (!isLastmod(date))
        throw new Error(
          `vite-seo: adapter "${name}": lastmod of "${path}" must be YYYY-MM-DD or RFC 3339, got "${date}"`,
        );
      const key = normalizePath(decode(path));
      if (!lastmod.has(key)) lastmod.set(key, date);
    }
  return {
    sources: data.flatMap(({ data: own }) => own.markdown ?? []),
    lastmod: Object.fromEntries(lastmod),
  };
}
