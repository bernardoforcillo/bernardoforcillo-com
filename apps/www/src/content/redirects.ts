import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import type { SiteRedirect } from '@bernardoforcillo/vite-seo/vite';
import { parse } from 'yaml';
import { splitBlogPath } from './lib.ts';

/**
 * The URL of a content file, by collection directory: the same paths the
 * `/blog`, `/notes` and `/projects` routes serve.
 */
const collections: Record<string, (metaPath: string) => string> = {
  blog: (metaPath) => {
    const { categorySlug, postSlug } = splitBlogPath(metaPath);
    return `/blog/${categorySlug}/${postSlug}`;
  },
  notes: (slug) => `/notes/${slug}`,
  projects: (slug) => `/projects/${slug}`,
};

const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/;

/** A 301 for every old URL a content file lists under `redirectFrom`. */
export async function contentRedirects(
  contentDir: string,
): Promise<SiteRedirect[]> {
  const entries = await readdir(contentDir, {
    recursive: true,
    withFileTypes: true,
  });
  const files = entries
    .filter((e) => e.isFile() && e.name.endsWith('.md'))
    .map((e) => join(e.parentPath, e.name))
    .sort();

  const redirects = new Map<string, SiteRedirect>();
  for (const file of files) {
    const [collection = '', ...rest] = file
      .slice(join(contentDir, '/').length, -'.md'.length)
      .split(/[\\/]/);
    const urlOf = collections[collection];
    const frontmatter = FRONTMATTER.exec(await readFile(file, 'utf8'))?.[1];
    if (!urlOf || frontmatter === undefined) continue;
    const { redirectFrom = [] } = (parse(frontmatter) ?? {}) as {
      redirectFrom?: string[];
    };
    const to = urlOf(rest.join('/'));
    for (const from of redirectFrom) {
      const taken = redirects.get(from);
      if (taken) {
        throw new Error(
          `redirectFrom "${from}" is claimed by both ${taken.to} and ${to}`,
        );
      }
      redirects.set(from, { from, to, status: 301 });
    }
  }
  return [...redirects.values()];
}
