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

const FRONTMATTER = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

/**
 * The `redirectFrom` of a file. Throws when the file declares one that cannot
 * be read: skipping it would drop a redirect without failing the build.
 */
async function redirectsDeclaredBy(file: string): Promise<string[]> {
  const text = await readFile(file, 'utf8');
  const frontmatter = FRONTMATTER.exec(text)?.[1];
  if (frontmatter === undefined) {
    if (/^\uFEFF?redirectFrom\s*:/m.test(text)) {
      throw new Error(`${file}: redirectFrom outside a readable frontmatter`);
    }
    return [];
  }
  let redirectFrom: unknown;
  try {
    redirectFrom = parse(frontmatter)?.redirectFrom;
  } catch (cause) {
    throw new Error(`${file}: invalid frontmatter`, { cause });
  }
  if (redirectFrom === undefined || redirectFrom === null) return [];
  if (
    !Array.isArray(redirectFrom) ||
    !redirectFrom.every((path) => typeof path === 'string')
  ) {
    throw new Error(`${file}: redirectFrom must be a list of paths`);
  }
  return redirectFrom;
}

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

  // Every URL first: a redirect must not take over a page that exists.
  const pages = new Map<string, string>();
  for (const file of files) {
    const [collection = '', ...rest] = file
      .slice(join(contentDir, '/').length, -'.md'.length)
      .split(/[\\/]/);
    const urlOf = collections[collection];
    if (urlOf) pages.set(urlOf(rest.join('/')), file);
  }

  const redirects = new Map<string, SiteRedirect>();
  for (const [to, file] of pages) {
    for (const from of await redirectsDeclaredBy(file)) {
      const existing = pages.get(from.replace(/(?!^)\/$/, ''));
      if (existing) {
        throw new Error(
          `redirectFrom "${from}" is the URL of an existing page (${existing}), declared by ${to} (${file})`,
        );
      }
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

/** Every redirect of the site: the fixed ones, then what the content declares. */
export async function siteRedirects(
  contentDir: string,
): Promise<SiteRedirect[]> {
  return [
    // The file behind "/" is not a second URL of the home page.
    { from: '/index.html', to: '/', status: 301 },
    ...(await contentRedirects(contentDir)),
  ];
}
