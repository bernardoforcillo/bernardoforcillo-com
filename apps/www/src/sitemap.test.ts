import { readdirSync } from 'node:fs';
import type { ContentEntry } from '@bernardoforcillo/vite-seo';
import { describe, expect, it } from 'vitest';
import { isIndexable } from '~/lib/seo/indexing';
import sitemap from './sitemap';

/** `_default.policies.index.tsx` -> `/policies`; layouts and params -> none. */
const staticRoutePaths = () =>
  readdirSync(new URL('./routes', import.meta.url))
    .filter((file) => /^_(default|bare)\..+\.tsx$/.test(file))
    .filter((file) => !file.includes('$'))
    .map((file) =>
      file
        .replace(/^_(default|bare)\./, '')
        .replace(/\.tsx$/, '')
        .replace(/(^|\.)index$/, '')
        .replaceAll('.', '/'),
    )
    .map((path) => `/${path}`);

const entry = (url: string, date?: string, updated?: string): ContentEntry => ({
  slug: url.replace(/^\//, ''),
  url,
  title: url,
  tags: [],
  body: '',
  file: `content${url}.md`,
  ...(date ? { date } : {}),
  ...(updated ? { updated } : {}),
});

const page = (url: string) => entry(url);

const build = () =>
  sitemap({
    siteUrl: 'https://bernardoforcillo.com',
    content: [
      entry('/blog/compliance/a', '2026-11-20'),
      entry('/blog/compliance/b', '2026-11-29'),
      entry('/blog/security/c', '2026-11-20', '2026-12-16'),
      entry('/blog/engineering/d', '2026-12-05'),
      entry('/blog/engineering/hello-world', '2026-12-24'),
      entry('/notes/first-note', '2026-12-24'),
      entry('/projects/amaro', '2026-06-11', '2026-12-16'),
    ],
    pages: [
      page('/'),
      page('/about'),
      page('/blog'),
      page('/blog/categories'),
      page('/notes'),
      page('/projects'),
      page('/policies/privacy-policy'),
      page('/404'),
      page('/wp-admin'),
      page('/blog/compliance/a#faq'),
    ],
  });

const byUrl = (entries: ReturnType<typeof build>) =>
  new Map(entries.map((e) => [e.url, e.lastModified]));

describe('sitemap', () => {
  it('never lists a #fragment URL', () => {
    expect(build().filter((e) => e.url.includes('#'))).toEqual([]);
  });

  it('dates content from updated, falling back to date', () => {
    const dates = byUrl(build());
    expect(dates.get('https://bernardoforcillo.com/blog/compliance/a')).toBe(
      '2026-11-20',
    );
    expect(dates.get('https://bernardoforcillo.com/blog/security/c')).toBe(
      '2026-12-16',
    );
  });

  it('lists each category hub, dated by its newest post', () => {
    const dates = byUrl(build());
    expect(dates.get('https://bernardoforcillo.com/blog/compliance')).toBe(
      '2026-11-29',
    );
    expect(dates.get('https://bernardoforcillo.com/blog/security')).toBe(
      '2026-12-16',
    );
    // A thin post is not listed itself, but it still changes the hub.
    expect(dates.get('https://bernardoforcillo.com/blog/engineering')).toBe(
      '2026-12-24',
    );
  });

  it('dates list pages by their newest indexable entry', () => {
    const dates = byUrl(build());
    expect(dates.get('https://bernardoforcillo.com/blog')).toBe('2026-12-24');
    expect(dates.get('https://bernardoforcillo.com/notes')).toBe('2026-12-24');
    expect(dates.get('https://bernardoforcillo.com')).toBe('2026-12-24');
    expect(dates.get('https://bernardoforcillo.com/projects')).toBe(
      '2026-12-16',
    );
  });

  it('dates static pages from a fixed date, not the build', () => {
    const dates = byUrl(build());
    expect(dates.get('https://bernardoforcillo.com/about')).toBe('2026-12-16');
    expect(
      dates.get('https://bernardoforcillo.com/policies/privacy-policy'),
    ).toBe('2026-11-29');
  });

  it('leaves out thin and non-content pages', () => {
    const urls = build().map((e) => e.url);
    for (const path of [
      '/blog/engineering/hello-world',
      '/notes/first-note',
      '/404',
      '/wp-admin',
    ]) {
      expect(urls).not.toContain(`https://bernardoforcillo.com${path}`);
    }
  });

  it('lists every URL once, and not all on the same day', () => {
    const entries = build();
    const urls = entries.map((e) => e.url);
    expect(new Set(urls).size).toBe(urls.length);
    expect(new Set(entries.map((e) => e.lastModified)).size).toBeGreaterThan(1);
  });
});

describe('sitemap static pages', () => {
  it('lists every indexable static route, even with no prerendered pages', () => {
    const urls = sitemap({
      siteUrl: 'https://bernardoforcillo.com',
      content: [entry('/blog/compliance/a', '2026-11-20')],
      pages: [],
    }).map((e) => new URL(e.url).pathname);
    const expected = staticRoutePaths().filter(isIndexable);
    expect(expected).toContain('/about');
    for (const path of expected) expect(urls).toContain(path);
  });
});
