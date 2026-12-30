import { describe, expect, it } from 'vitest';
import { siteFixture } from '../check/test-helpers';
import type { MarkdownSource } from '../core/adapter';
import { markdownCopies, markdownFile } from './markdown';

const page = (title: string, main: string, head = '') =>
  `<!doctype html><html><head><title>${title}</title>${head}</head><body><main>${main}</main></body></html>`;

const source = (
  path: string,
  over: Partial<MarkdownSource> = {},
): MarkdownSource => ({
  path,
  body: `from ${path}\n`,
  from: 'content',
  ...over,
});

describe('markdownFile', () => {
  it('names copies of encoded and slashed paths', () => {
    expect(markdownFile('/')).toBe('index.md');
    expect(markdownFile('/blog/caf%C3%A9/')).toBe('blog/café.md');
    expect(markdownFile('/a/b')).toBe('a/b.md');
  });
});

describe('markdownCopies', () => {
  const post = '<h1>Post</h1><p>Text</p>';

  it('adapter source wins over the HTML copy', () => {
    const site = siteFixture({ '/blog/post': page('Post', post) });
    expect(
      markdownCopies(site, [source('/blog/post')], { fromHtml: true }),
    ).toEqual({
      copies: [
        {
          path: '/blog/post',
          file: 'blog/post.md',
          body: 'from /blog/post\n',
          source: 'adapter',
        },
      ],
      notices: ['markdown of 1 page(s) from adapters instead of the HTML'],
    });
  });

  it('drops sources for the 404 and unknown paths, with notices', () => {
    const site = siteFixture({ '/404': page('No', '<p>x</p>') });
    const { copies, notices } = markdownCopies(
      site,
      [source('/404'), source('/nope')],
      { fromHtml: false },
    );
    expect(copies).toEqual([]);
    expect(notices).toEqual([
      'markdown source for /404 from content dropped: the 404 page',
      'markdown source for /nope from content dropped: not a page of the build',
    ]);
  });

  it('drops a source whose file is outside the build', () => {
    const outside = [
      '../x.md',
      'blog/../../x.md',
      '..\\x.md',
      '/x.md',
      '\\\\host\\x.md',
      'C:/x.md',
    ];
    const { copies, notices } = markdownCopies(
      siteFixture({}),
      [
        ...outside.map((file, i) => ({ ...source(`/p${i}`), file })),
        { ...source('/ok'), file: 'blog/a..b.md' },
      ],
      { fromHtml: false },
    );
    expect(copies.map((copy) => copy.file)).toEqual(['blog/a..b.md']);
    expect(notices.slice(0, outside.length)).toEqual(
      outside.map(
        (file, i) =>
          `markdown source for /p${i} from content dropped: its file "${file}" is outside the build`,
      ),
    );
  });

  it('keeps the first of two sources for a page', () => {
    const site = siteFixture(
      { '/a/': page('A', post) },
      { trailingSlash: 'always' },
    );
    const { copies, notices } = markdownCopies(
      site,
      [
        source('/a', { file: 'a/index.md' }),
        source('/a/', { from: 'prerender' }),
      ],
      { fromHtml: false },
    );
    expect(copies).toMatchObject([
      { path: '/a/', file: 'a/index.md', body: 'from /a\n' },
    ]);
    expect(notices).toEqual([
      'markdown source for /a/ from prerender dropped: content already supplies it',
    ]);
  });

  it('an HTML copy is titled by the main h1', () => {
    const site = siteFixture({
      '/post': page(
        'Post | Example',
        post,
        '<meta name="description" content="About it">',
      ),
      '/other': page('Other | Example', '<p>Text</p>'),
    });
    const { copies, notices } = markdownCopies(site, [], { fromHtml: true });
    expect(copies.map((c) => [c.path, c.source, c.body])).toEqual([
      [
        '/other',
        'html',
        '---\ntitle: Other | Example\nurl: /other\n---\n\nText',
      ],
      [
        '/post',
        'html',
        '---\ntitle: Post\nurl: /post\ndescription: About it\n---\n\n# Post\n\nText',
      ],
    ]);
    expect(notices).toEqual([]);
  });

  it('no HTML copy for noindex and 404 pages', () => {
    const noindex = '<meta name="robots" content="noindex">';
    const site = siteFixture({
      '/404': page('No', post),
      '/empty': page('Empty', ''),
      '/hidden': page('Hidden', post, noindex),
      '/draft': page('Draft', post, noindex),
    });
    const { copies, notices } = markdownCopies(site, [source('/draft')], {
      fromHtml: true,
    });
    // An adapter may still supply a noindex page.
    expect(copies.map((c) => [c.path, c.source])).toEqual([
      ['/draft', 'adapter'],
    ]);
    expect(notices).toEqual([]);
  });

  it('no HTML copy for a page that sends visitors on or names another', () => {
    const site = siteFixture({
      '/old': page(
        'Redirecting',
        post,
        '<meta http-equiv="refresh" content="0;url=/new">',
      ),
      '/dup': page('Dup', post, '<link rel="canonical" href="/new">'),
      '/new': page('New', post),
    });
    const { copies } = markdownCopies(site, [], { fromHtml: true });
    expect(copies.map((c) => c.path)).toEqual(['/new']);
  });

  it('writes a source with a file of its own when no page matches', () => {
    const site = siteFixture({ '/': page('App', '') });
    const { copies, notices } = markdownCopies(
      site,
      [
        source('/blog/post', { file: 'blog/post.md' }),
        source('/404', { file: '404.md' }),
      ],
      { fromHtml: false },
    );
    expect(copies.map((c) => [c.path, c.file])).toEqual([
      ['/blog/post', 'blog/post.md'],
    ]);
    expect(notices).toEqual([
      'markdown source for /404 from content dropped: the 404 page',
      '1 markdown source(s) written without a page in the build: /blog/post',
    ]);
  });

  it('keeps a twin already in the build', () => {
    const site = siteFixture(
      { '/blog/post': page('Post', post), '/docs': page('Docs', post) },
      { files: new Set(['blog/post.md', 'docs/index.md']) },
    );
    expect(markdownCopies(site, [], { fromHtml: true })).toEqual({
      copies: [],
      notices: [
        'kept blog/post.md already in the build',
        'kept docs/index.md already in the build',
      ],
    });
  });

  it('never writes one file twice', () => {
    const site = siteFixture({
      '/': page('Home', post),
      '/index': page('Index', post),
    });
    const { copies, notices } = markdownCopies(site, [], { fromHtml: true });
    expect(copies.map((c) => c.path)).toEqual(['/']);
    expect(notices).toEqual([
      'markdown copy of /index dropped: index.md is that of /',
    ]);
  });
});
