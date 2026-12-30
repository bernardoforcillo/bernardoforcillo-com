import { describe, expect, it } from 'vitest';
import { readGraph } from '../check/rules/nodes';
import { ALL_RULES, checkSite } from '../check/run';
import { correctPage, correctSite, siteFixture } from '../check/test-helpers';
import type { Site } from '../core/site';
import { completePage, formatAdded } from './index';
import type { CompleteOptions } from './types';

const opts: CompleteOptions = {
  site: { name: 'Example', author: { name: 'Ada Example' } },
  markdown: new Map([['/bare', '/bare.md']]),
  kinds: {
    canonical: true,
    ogUrl: true,
    ogSiteName: true,
    markdownLink: true,
    graph: true,
    fields: true,
    breadcrumbs: true,
  },
};

const complete = (site: Site, path: string, html: string) => {
  const page = site.byPath.get(path);
  if (!page) throw new Error(`no page ${path}`);
  return { page, ...completePage(site, page, html, opts) };
};

const BARE = correctPage('/bare', {
  title: 'Bare </script> page',
  canonical: '',
  markdown: '',
  jsonLd: {
    '@type': 'Article',
    '@id': '#article',
    datePublished: '2026-01-02',
  },
});

describe('completePage', () => {
  it('only adds, just before </head>', () => {
    const site = correctSite({ '/bare': BARE });
    const { html = '', added } = complete(site, '/bare', BARE);
    const at = BARE.indexOf('</head>');
    const fragment = html.slice(at, html.length - (BARE.length - at));
    expect(html).toBe(BARE.slice(0, at) + fragment + BARE.slice(at));
    expect(fragment).toMatch(
      /^<link rel="canonical" .*<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@graph":\[.*\]\}<\/script>$/,
    );
    expect(fragment.match(/<\/script>/g)).toHaveLength(1);
    expect(added.map((a) => a.kind)).toEqual([
      'canonical',
      'ogUrl',
      'ogSiteName',
      'markdownLink',
      'graph',
      'fields',
      'breadcrumbs',
    ]);
  });

  it('completePage is byte-stable', () => {
    const run = (html: string) =>
      complete(correctSite({ '/bare': html }), '/bare', html);
    const { html = '' } = run(BARE);
    expect(run(BARE).html).toBe(html);
    // A completed page has nothing left to add.
    const again = run(html);
    expect(again.html).toBeUndefined();
    expect(again.added).toEqual([]);
  });

  it('completePage refreshes the graph cache', () => {
    const site = correctSite({ '/bare': BARE });
    const before = site.byPath.get('/bare');
    if (before) readGraph(before);
    const { page } = complete(site, '/bare', BARE);
    expect(readGraph(page).nodes.flatMap((n) => n.types)).toContain('WebSite');
    expect(page).toMatchObject({
      canonical: 'https://example.com/bare',
      markdownAlternate: '/bare.md',
      og: { 'og:url': 'https://example.com/bare', 'og:site_name': 'Example' },
    });
  });

  it('leaves a page without </head> and a noindex page unchanged', () => {
    const open = '<title>A</title><p>Text';
    const hidden = correctPage('/hidden', {
      head: '<meta name="robots" content="noindex">',
    });
    const site = siteFixture({ '/open': open, '/hidden': hidden });
    const { page, ...result } = complete(site, '/open', open);
    expect(result).toEqual({
      html: undefined,
      added: [],
      notices: ['nothing added to /open: no </head>'],
    });
    expect(page.canonical).toBeUndefined();
    expect(page.jsonLd).toEqual([]);
    const { page: _, ...unchanged } = complete(site, '/hidden', hidden);
    expect(unchanged).toEqual({ added: [], notices: [] });
  });

  it('ignores a <base href> that is no URL', () => {
    const html = BARE.replace('<head>', '<head><base href="http://">');
    const { page, added } = complete(
      correctSite({ '/bare': html }),
      '/bare',
      html,
    );
    expect(page.base).toBe('http://');
    expect(page.canonical).toBe('https://example.com/bare');
    expect(added.map((a) => a.kind)).toContain('fields');
  });

  it('adds nothing the structured data rules report', () => {
    const site = correctSite({ '/bare': BARE });
    for (const page of site.pages) completePage(site, page, BARE, opts);
    const { findings } = checkSite(site, ALL_RULES);
    expect(
      findings.filter(
        (f) =>
          f.rule === 'og-url-mismatch' ||
          (f.rule.startsWith('jsonld-') && f.rule !== 'jsonld-recommended'),
      ),
    ).toEqual([]);
  });
});

describe('formatAdded', () => {
  it('gives one line per page, then the total', () => {
    expect(
      formatAdded([
        { page: '/', kind: 'canonical', detail: 'x' },
        { page: '/', kind: 'graph', detail: 'x' },
        { page: '/a', kind: 'graph', detail: 'x' },
      ]),
    ).toBe(
      'added canonical, graph to /\nadded graph to /a\n3 addition(s) on 2 page(s)',
    );
  });
});
