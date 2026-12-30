import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { XMLParser } from 'fast-xml-parser';
import { afterEach, describe, expect, it } from 'vitest';
import { siteFixture } from '../check/test-helpers';
import { scanPage } from '../core/page';
import { loadSite } from '../core/site';
import type { ManifestInputs } from '../manifest/collect';
import { manifestOf } from '../manifest/finalize';
import { ownLastmod, pageDate, sitemapFiles } from './sitemap';

const ORIGIN = 'https://example.com';

/** A page whose article and `article:*` meta have the given dates. */
const dated = (
  article: Record<string, unknown>,
  og: Record<string, string> = {},
) =>
  scanPage(
    `<html><head>${Object.entries(og)
      .map(([k, v]) => `<meta property="article:${k}" content="${v}">`)
      .join(
        '',
      )}<script type="application/ld+json">${JSON.stringify({ '@type': 'BlogPosting', ...article })}</script></head><body></body></html>`,
  );

describe('pageDate', () => {
  const og = { modified_time: '2026-03-03', published_time: '2026-01-01' };

  it('pageDate prefers dateModified, then article:modified_time, then published', () => {
    const published = { datePublished: '2026-02-02' };
    expect(
      pageDate(dated({ ...published, dateModified: '2026-04-04' }, og)),
    ).toBe('2026-04-04');
    expect(pageDate(dated(published, og))).toBe('2026-03-03');
    expect(pageDate(dated(published, { published_time: '2026-01-01' }))).toBe(
      '2026-02-02',
    );
    expect(pageDate(dated({}, { published_time: '2026-01-01' }))).toBe(
      '2026-01-01',
    );
    expect(pageDate(dated({}))).toBeUndefined();
  });

  it('pageDate skips an invalid date', () => {
    expect(pageDate(dated({ dateModified: '2026-12-16T10:00' }, og))).toBe(
      '2026-03-03',
    );
    expect(pageDate(dated({ dateModified: '2026-12-16T10:00' }))).toBe(
      undefined,
    );
  });

  it('ignores the article a page only mentions', () => {
    expect(
      pageDate(
        dated({
          '@type': 'WebPage',
          citation: { '@type': 'Article', dateModified: '2026-04-04' },
        }),
      ),
    ).toBeUndefined();
  });

  it('takes no date of one article for a page of several', () => {
    const post = (dateModified: string) => ({
      '@type': 'BlogPosting',
      dateModified,
    });
    const graph = [post('2020-01-01'), post('2026-01-01')];
    expect(
      pageDate(dated({ '@type': undefined, '@graph': graph })),
    ).toBeUndefined();
  });

  it("reads the dates of the page's own WebPage node, after its article's", () => {
    const webpage = { '@type': 'AboutPage', dateModified: '2026-03-03' };
    expect(pageDate(dated(webpage))).toBe('2026-03-03');
    const mainEntity = { '@type': 'Article', dateModified: '2026-04-04' };
    expect(pageDate(dated({ ...webpage, mainEntity }))).toBe('2026-04-04');
  });
});

describe('ownLastmod', () => {
  it('ownLastmod order is explicit, page, content', () => {
    const page = dated({ dateModified: '2026-04-04' });
    const bare = dated({});
    const sources = {
      explicit: { '/a/': '2026-05-05' },
      content: { '/a': '2026-01-01' },
    };
    expect(ownLastmod('/a/', page, sources, false)).toBe('2026-05-05');
    expect(ownLastmod('/a', page, sources, true)).toBe('2026-05-05');
    expect(ownLastmod('/a', page, sources, false)).toBe('2026-04-04');
    expect(ownLastmod('/a', bare, sources, false)).toBe('2026-01-01');
    expect(ownLastmod('/b', bare, sources, true)).toBeUndefined();
  });
});

describe('sitemapFiles', () => {
  const names = ['a', 'b', 'c', 'd', 'e'];
  const urls = names.map((name, i) => ({
    url: `${ORIGIN}/${name}`,
    lastModified: i === 4 ? undefined : `2026-01-0${i + 1}`,
  }));
  const parse = (xml: string | undefined) =>
    new XMLParser({
      parseTagValue: false,
      isArray: (name) => name === 'url' || name === 'sitemap',
    }).parse(xml ?? '');
  const locs = (xml: string | undefined): string[] =>
    parse(xml).urlset.url.map((u: { loc: string }) => u.loc);

  let dist: string | undefined;
  afterEach(async () => {
    if (dist) await rm(dist, { recursive: true, force: true });
  });

  it('is one sitemap.xml within the limits', () => {
    const files = sitemapFiles(urls, ORIGIN, { maxUrls: 5 });
    expect([...files.keys()]).toEqual(['sitemap.xml']);
    expect(locs(files.get('sitemap.xml'))).toHaveLength(5);
    expect([...sitemapFiles([], ORIGIN).keys()]).toEqual(['sitemap.xml']);
  });

  it('splits into a sitemap index', async () => {
    const files = sitemapFiles(urls, ORIGIN, { maxUrls: 2 });
    expect([...files.keys()].sort()).toEqual([
      'sitemap-1.xml',
      'sitemap-2.xml',
      'sitemap-3.xml',
      'sitemap.xml',
    ]);
    expect(parse(files.get('sitemap.xml')).sitemapindex.sitemap).toEqual([
      { loc: `${ORIGIN}/sitemap-1.xml`, lastmod: '2026-01-02' },
      { loc: `${ORIGIN}/sitemap-2.xml`, lastmod: '2026-01-04' },
      { loc: `${ORIGIN}/sitemap-3.xml` },
    ]);

    dist = await mkdtemp(join(tmpdir(), 'vite-seo-sitemap-'));
    for (const name of names)
      files.set(`${name}.html`, `<!doctype html><title>${name}</title>`);
    for (const [file, body] of files) {
      await mkdir(dirname(join(dist, file)), { recursive: true });
      await writeFile(join(dist, file), body);
    }
    const site = await loadSite(dist, { origin: ORIGIN });
    expect(site.pages.map((p) => [p.path, p.inSitemap])).toEqual(
      names.map((name) => [`/${name}`, true]),
    );
  });

  it('splits by bytes', () => {
    const files = sitemapFiles(urls, ORIGIN, { maxBytes: 400 });
    const index = files.get('sitemap.xml');
    files.delete('sitemap.xml');
    expect(files.size).toBeGreaterThan(1);
    expect(parse(index).sitemapindex.sitemap).toHaveLength(files.size);
    for (const xml of files.values())
      expect(Buffer.byteLength(xml)).toBeLessThanOrEqual(400);
    expect([...files.values()].flatMap(locs)).toEqual(urls.map((u) => u.url));
  });

  it('fills each file up to the byte limit, alternates included', () => {
    const one = {
      url: `${ORIGIN}/è`,
      alternates: { languages: { it: `${ORIGIN}/è` } },
    };
    const two = sitemapFiles([one, one], ORIGIN).get('sitemap.xml') ?? '';
    const maxBytes = Buffer.byteLength(two);
    const files = sitemapFiles([one, one, one, one], ORIGIN, { maxBytes });
    expect(files.get('sitemap-1.xml')).toBe(two);
    expect(files.get('sitemap-2.xml')).toBe(two);
    expect(files.size).toBe(3);
  });

  it('encodes locs', () => {
    const site = siteFixture(
      { '/blog/café/': '<html><head><title>C</title></head></html>' },
      { trailingSlash: 'always' },
    );
    const inputs: ManifestInputs = {
      origin: ORIGIN,
      options: { trailingSlash: 'always', aliasHosts: [], precompress: false },
      templates: [],
      lastmod: {},
      sitemap: {},
      redirects: [],
    };
    const { sitemap } = manifestOf(site, inputs, {}, () => {});
    expect(sitemap.get('sitemap.xml')).toContain(
      '<loc>https://example.com/blog/caf%C3%A9/</loc>',
    );
  });
});
