import { describe, expect, it } from 'vitest';
import { readGraph } from '../check/rules/nodes';
import { correctPage, siteFixture } from '../check/test-helpers';
import type { Site } from '../core/site';
import { graphBlock } from './graph';
import {
  COMPLETE_KINDS,
  type CompleteKind,
  type CompleteOptions,
  type SiteIdentity,
} from './types';

const ORIGIN = 'https://example.com';
const example: SiteIdentity = { name: 'Example' };

const options = (
  site?: SiteIdentity,
  off: CompleteKind[] = [],
): CompleteOptions => ({
  site,
  markdown: new Map(),
  kinds: Object.fromEntries(
    COMPLETE_KINDS.map((kind) => [kind, !off.includes(kind)]),
  ) as CompleteOptions['kinds'],
});

const pageOf = (site: Site, path: string) => {
  const page = site.byPath.get(path);
  if (!page) throw new Error(`no page ${path}`);
  return page;
};
const run = (site: Site, path: string, opts: CompleteOptions) =>
  graphBlock(site, pageOf(site, path), opts);

/** The page's graph with the block added. */
const completed = (site: Site, path: string, graph: unknown) =>
  readGraph({
    jsonLd: [
      ...pageOf(site, path).jsonLd,
      { raw: '', value: { '@graph': graph } },
    ],
  });
const dangling = (graph: ReturnType<typeof readGraph>) =>
  graph.references.filter(({ id }) => !graph.byId.has(id));

const POST = `${ORIGIN}/blog/post`;
/** A page with an article of nothing but a type and, by default, an id. */
const articlePage = (node: object = { '@id': `${POST}#article` }) =>
  correctPage('/blog/post', {
    title: 'The post | Example',
    description: 'What it says.',
    head: `<meta property="og:image" content="${ORIGIN}/cover.png"><meta property="article:published_time" content="2026-01-02">`,
    jsonLd: { '@type': 'BlogPosting', ...node },
  });

describe('graphBlock', () => {
  it('builds one linked graph for a bare article page', () => {
    const site = siteFixture({ '/blog/post': articlePage() });
    const { graph, added, notices } = run(
      site,
      '/blog/post',
      options({
        ...example,
        logo: '/logo.png',
        sameAs: ['https://social.example/example'],
      }),
    );
    expect(graph).toEqual([
      {
        '@type': 'WebSite',
        '@id': `${ORIGIN}/#website`,
        url: `${ORIGIN}/`,
        name: 'Example',
        publisher: { '@id': `${ORIGIN}/#organization` },
      },
      {
        '@type': 'Organization',
        '@id': `${ORIGIN}/#organization`,
        name: 'Example',
        url: `${ORIGIN}/`,
        logo: `${ORIGIN}/logo.png`,
        sameAs: ['https://social.example/example'],
      },
      {
        '@type': 'WebPage',
        '@id': POST,
        url: POST,
        name: 'The post | Example',
        description: 'What it says.',
        inLanguage: 'en',
        isPartOf: { '@id': `${ORIGIN}/#website` },
      },
      {
        '@id': `${POST}#article`,
        headline: 'The post',
        description: 'What it says.',
        image: `${ORIGIN}/cover.png`,
        datePublished: '2026-01-02',
        mainEntityOfPage: { '@id': POST },
      },
    ]);
    expect(added.map((a) => [a.kind, a.detail])).toEqual([
      ['graph', 'WebSite, Organization, WebPage'],
      [
        'fields',
        'headline, description, image, datePublished, mainEntityOfPage',
      ],
    ]);
    expect(notices).toEqual([]);
    const all = completed(site, '/blog/post', graph);
    expect(all.references.length).toBeGreaterThan(0);
    expect(dangling(all)).toEqual([]);
  });

  it('adds the author and links the article to it', () => {
    const site = siteFixture({ '/blog/post': articlePage() });
    const author = { name: 'Ada', url: `${ORIGIN}/ada` };
    const { graph } = run(site, '/blog/post', options({ ...example, author }));
    expect(graph?.[2]).toEqual({
      '@type': 'Person',
      '@id': `${ORIGIN}/#author`,
      ...author,
    });
    expect(graph?.at(-1)?.author).toEqual({ '@id': `${ORIGIN}/#author` });

    const own = run(
      site,
      '/blog/post',
      options({ name: 'Ada', type: 'Person' }),
    ).graph;
    expect(own?.map((node) => node['@type'])).toEqual([
      'WebSite',
      'Person',
      'WebPage',
      undefined,
    ]);
    expect(own?.at(-1)?.author).toEqual({ '@id': `${ORIGIN}/#person` });
  });

  it("reuses the author's nodes by @id and type", () => {
    const site = siteFixture({ '/blog/post': correctPage('/blog/post') });
    const { graph } = run(
      site,
      '/blog/post',
      options({ name: 'Ada Example', type: 'Person' }),
    );
    expect(graph).toEqual([
      {
        '@type': 'WebPage',
        '@id': POST,
        url: POST,
        name: 'blog/post | Example',
        description: 'What the page blog/post of Example is about.',
        inLanguage: 'en',
        isPartOf: { '@id': `${ORIGIN}/#website` },
      },
      {
        '@id': `${POST}#article`,
        description: 'What the page blog/post of Example is about.',
      },
    ]);
  });

  it('references a WebPage only when it is the page itself', () => {
    const article = { '@type': 'Article', '@id': '#article' };
    const link = (node: object) => {
      const jsonLd = [{ ...article, ...node }];
      const site = siteFixture({ '/a': correctPage('/a', { jsonLd }) });
      const { graph } = run(site, '/a', options());
      expect(graph?.some((n) => n['@type'] === 'WebPage')).toBe(false);
      return graph?.[0]?.mainEntityOfPage;
    };
    expect(
      link({ isPartOf: { '@type': 'WebPage', '@id': '/a#webpage' } }),
    ).toEqual({ '@id': '/a#webpage' });
    expect(
      link({ citation: { '@type': 'WebPage', '@id': '/b' } }),
    ).toBeUndefined();
    expect(link({ isPartOf: { '@type': 'WebPage' } })).toBeUndefined();
    // The article itself has the id of the page.
    expect(link({ '@id': `${ORIGIN}/a` })).toBeUndefined();
  });

  it('knows the page by an @id in the form the canonical is written', () => {
    for (const [path, url] of [
      ['/', ORIGIN],
      ['/café', `${ORIGIN}/café`],
    ] as const) {
      const jsonLd = { '@type': 'Blog', '@id': url };
      const html = correctPage(path, { canonical: url, jsonLd });
      const { graph } = run(siteFixture({ [path]: html }), path, options());
      expect(graph).toBeUndefined();
    }
  });

  it('adds only the WebPage without a site identity', () => {
    const site = siteFixture({ '/a': correctPage('/a', { jsonLd: '' }) });
    const { graph } = run(site, '/a', options());
    expect(graph?.map((node) => node['@type'])).toEqual(['WebPage']);
    expect(graph?.[0]).not.toHaveProperty('isPartOf');
  });

  it('skips fields on a node without @id', () => {
    const site = siteFixture({ '/blog/post': articlePage({}) });
    const { added, notices } = run(site, '/blog/post', options(example));
    expect(added.map((a) => a.kind)).toEqual(['graph']);
    expect(notices).toEqual(['fields skipped on /blog/post: node without @id']);
  });

  it('skips fields when the page does not tell which article it is about', () => {
    const post = (id: string) => ({ '@type': 'BlogPosting', '@id': id });
    const fields = (ids: string[]) => {
      const jsonLd = { '@graph': ids.map(post) };
      const site = siteFixture({ '/blog': correctPage('/blog', { jsonLd }) });
      const { graph, notices } = run(site, '/blog', options());
      const nodes = graph?.filter((node) => !node['@type']) ?? [];
      return { ids: nodes.map((node) => node['@id']), notices };
    };
    expect(fields(['/blog/a#article', '/blog/b#article'])).toEqual({
      ids: [],
      notices: ['fields skipped on /blog: node of another page'],
    });
    expect(fields(['#a', '#b'])).toEqual({
      ids: [],
      notices: ['fields skipped on /blog: 2 articles'],
    });
    expect(fields(['#a', '/blog/b#article']).ids).toEqual(['#a']);
  });

  it('takes a visible date for datePublished, and only a date', () => {
    const published = (datetime: string) => {
      const page = correctPage('/a', {
        body: `<time datetime="${datetime}">x</time>`,
        jsonLd: { '@type': 'Article', '@id': '#a' },
      });
      const { graph } = run(siteFixture({ '/a': page }), '/a', options());
      return graph?.at(-1)?.datePublished;
    };
    expect(published('2026-03-04')).toBe('2026-03-04');
    expect(published('PT5M')).toBeUndefined();
  });

  it('writes no dangling reference', () => {
    const site = siteFixture({ '/blog/post': articlePage() });
    const { graph } = run(
      site,
      '/blog/post',
      options({ ...example, author: { name: 'Ada' } }, ['graph']),
    );
    expect(graph).toHaveLength(1);
    expect(graph?.[0]).not.toHaveProperty('mainEntityOfPage');
    expect(graph?.[0]).not.toHaveProperty('author');
    expect(dangling(completed(site, '/blog/post', graph))).toEqual([]);

    const nameless = siteFixture({
      '/a': correctPage('/a', { jsonLd: { '@type': 'WebSite' } }),
    });
    const page = run(nameless, '/a', options(example)).graph?.at(-1);
    expect(page?.['@type']).toBe('WebPage');
    expect(page).not.toHaveProperty('isPartOf');
  });

  it('breadcrumbs only when every ancestor is a page', () => {
    const post = correctPage('/blog/post', { jsonLd: '' });
    const pages = { '/': correctPage('/'), '/blog/post': post };
    const crumbs = (site: Site) =>
      run(site, '/blog/post', options(example)).graph?.find(
        (node) => node['@type'] === 'BreadcrumbList',
      );
    expect(crumbs(siteFixture(pages))).toBeUndefined();

    const site = siteFixture({
      ...pages,
      '/blog': correctPage('/blog', { title: 'Blog | Example' }),
    });
    expect(crumbs(site)).toEqual({
      '@type': 'BreadcrumbList',
      '@id': `${POST}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${ORIGIN}/` },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Blog',
          item: `${ORIGIN}/blog`,
        },
        { '@type': 'ListItem', position: 3, name: 'blog/post' },
      ],
    });
    const { graph } = run(site, '/blog/post', options(example));
    expect(
      graph?.find((node) => node['@type'] === 'WebPage')?.breadcrumb,
    ).toEqual({ '@id': `${POST}#breadcrumb` });
    expect(run(site, '/', options(example)).added).toEqual([
      expect.objectContaining({ kind: 'graph' }),
      expect.objectContaining({ kind: 'fields' }),
    ]);
  });

  it('breadcrumbs under trailingSlash always', () => {
    const page = (path: string) => correctPage(path, { jsonLd: '' });
    const site = siteFixture(
      {
        '/': page('/'),
        '/blog/': page('/blog/'),
        '/blog/café/': correctPage('/blog/café/', {
          jsonLd: '',
          canonical: '',
        }),
      },
      { trailingSlash: 'always' },
    );
    const crumbs = run(site, '/blog/café/', options(example)).graph?.at(-1);
    expect(crumbs?.['@id']).toBe(`${ORIGIN}/blog/caf%C3%A9/#breadcrumb`);
    expect(
      (crumbs?.itemListElement as { item?: string }[]).map((i) => i.item),
    ).toEqual([`${ORIGIN}/`, `${ORIGIN}/blog/`, undefined]);
  });

  it('puts the base in every id', () => {
    const site = siteFixture(
      { '/a': correctPage('/a', { jsonLd: '', canonical: '' }) },
      { base: '/docs' },
    );
    const { graph } = run(site, '/a', options(example));
    expect(graph?.map((node) => node['@id'])).toEqual([
      `${ORIGIN}/docs/#website`,
      `${ORIGIN}/docs/#organization`,
      `${ORIGIN}/docs/a`,
    ]);
  });
});
