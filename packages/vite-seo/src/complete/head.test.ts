import { describe, expect, it } from 'vitest';
import { correctPage, siteFixture } from '../check/test-helpers';
import type { Site } from '../core/site';
import { completable, headTags } from './head';
import {
  COMPLETE_KINDS,
  type CompleteKind,
  type CompleteOptions,
} from './types';

const options = (
  opts: Partial<Omit<CompleteOptions, 'kinds'>> = {},
  off: CompleteKind[] = [],
): CompleteOptions => ({
  markdown: new Map(),
  ...opts,
  kinds: Object.fromEntries(
    COMPLETE_KINDS.map((kind) => [kind, !off.includes(kind)]),
  ) as CompleteOptions['kinds'],
});

const pageOf = (site: Site, path: string) => {
  const page = site.byPath.get(path);
  if (!page) throw new Error(`no page ${path}`);
  return page;
};
const run = (site: Site, path: string, opts = options()) =>
  headTags(site, pageOf(site, path), opts);

const BARE =
  '<html><head><title>A</title></head><body><main>A</main></body></html>';
const example = { name: 'Example' };

describe('headTags', () => {
  it('adds a canonical, og:url, og:site_name and markdown link to a bare page', () => {
    const site = siteFixture({ '/a': BARE });
    const opts = options({
      site: { name: 'Ada & "Co"' },
      markdown: new Map([['/a', '/a.md']]),
    });
    expect(run(site, '/a', opts)).toEqual({
      tags: [
        '<link rel="canonical" href="https://example.com/a">',
        '<meta property="og:url" content="https://example.com/a">',
        '<meta property="og:site_name" content="Ada &amp; &quot;Co&quot;">',
        '<link rel="alternate" type="text/markdown" href="/a.md">',
      ],
      added: [
        { page: '/a', kind: 'canonical', detail: 'https://example.com/a' },
        { page: '/a', kind: 'ogUrl', detail: 'https://example.com/a' },
        { page: '/a', kind: 'ogSiteName', detail: 'Ada & "Co"' },
        { page: '/a', kind: 'markdownLink', detail: '/a.md' },
      ],
      patch: {
        canonical: 'https://example.com/a',
        og: { 'og:url': 'https://example.com/a', 'og:site_name': 'Ada & "Co"' },
        markdownAlternate: '/a.md',
      },
    });
  });

  it('adds nothing a page already has', () => {
    const site = siteFixture({
      '/blog/post': correctPage('/blog/post', {
        head: '<meta property="og:url" content="https://example.com/blog/post"><meta property="og:site_name" content="Example">',
      }),
    });
    const markdown = new Map([['/blog/post', '/other.md']]);
    expect(
      run(site, '/blog/post', options({ site: example, markdown })),
    ).toEqual({ tags: [], added: [], patch: {} });
  });

  it("takes og:url from the author's canonical, made absolute", () => {
    const ogUrl = (canonical: string) =>
      run(
        siteFixture({ '/a': correctPage('/a', { canonical }) }),
        '/a',
        options({}, ['canonical']),
      ).tags;
    expect(ogUrl('/a')).toEqual([
      '<meta property="og:url" content="https://example.com/a">',
    ]);
    // Relative to the directory the page may be served as.
    expect(ogUrl('./')).toEqual([
      '<meta property="og:url" content="https://example.com/a">',
    ]);
    expect(ogUrl('https://example.com/a/')).toEqual([
      '<meta property="og:url" content="https://example.com/a/">',
    ]);
  });

  it('leaves special pages alone', () => {
    const site = siteFixture({
      '/': BARE,
      '/404': BARE,
      '/hidden': BARE.replace(
        '<title>',
        '<meta name="robots" content="noindex"><title>',
      ),
      '/moved': BARE.replace(
        '<title>',
        '<meta http-equiv="refresh" content="0; url=/"><title>',
      ),
      '/copy': BARE.replace(
        '<title>',
        '<link rel="canonical" href="/"><title>',
      ),
    });
    const opts = options({ site: example });
    for (const path of ['/404', '/hidden', '/moved', '/copy']) {
      expect(completable(site, pageOf(site, path))).toBe(false);
      expect(run(site, path, opts).tags).toEqual([]);
    }
    expect(completable(site, pageOf(site, '/'))).toBe(true);
  });

  it('each kind can be turned off', () => {
    const site = siteFixture({ '/a': BARE });
    const markdown = new Map([['/a', '/a.md']]);
    expect(run(site, '/a', options({ markdown }, ['canonical'])).tags).toEqual([
      '<meta property="og:url" content="https://example.com/a">',
      '<link rel="alternate" type="text/markdown" href="/a.md">',
    ]);
    expect(
      run(site, '/a', options({ markdown }, ['markdownLink'])).tags,
    ).toEqual([
      '<link rel="canonical" href="https://example.com/a">',
      '<meta property="og:url" content="https://example.com/a">',
    ]);
    expect(
      run(site, '/a', options({ site: example }, ['ogUrl', 'ogSiteName'])).tags,
    ).toEqual(['<link rel="canonical" href="https://example.com/a">']);
  });

  it('uses the trailing slash policy', () => {
    const site = siteFixture({ '/blog/': BARE }, { trailingSlash: 'always' });
    expect(run(site, '/blog/').tags[0]).toBe(
      '<link rel="canonical" href="https://example.com/blog/">',
    );
  });

  it('encodes the derived canonical', () => {
    const site = siteFixture(
      { '/blog/café/': BARE },
      { trailingSlash: 'always' },
    );
    const markdown = new Map([['/blog/café/', '/blog/caf%C3%A9.md']]);
    const { tags } = run(site, '/blog/café/', options({ markdown }));
    expect(tags[0]).toContain('href="https://example.com/blog/caf%C3%A9/"');
    expect(tags[2]).toContain('href="/blog/caf%C3%A9.md"');
  });
});
