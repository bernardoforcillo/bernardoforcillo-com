import { describe, expect, it } from 'vitest';
import { siteFixture } from '../check/test-helpers';
import type { Site } from '../core/site';
import type { MetadataRoute } from '../types';
import { llmsOutputs } from './llms';
import { type MarkdownCopy, markdownCopies } from './markdown';

const NOINDEX = '<meta name="robots" content="noindex">';

const page = (title: string, description = '', head = '') =>
  `<html><head><title>${title}</title>${description && `<meta name="description" content="${description}">`}${head}</head><body><main><p>Text of ${title}</p></main></body></html>`;

const copiesOf = (site: Site) =>
  markdownCopies(site, [], { fromHtml: true }).copies;

const outputs = (
  site: Site,
  copies: MarkdownCopy[] = copiesOf(site),
  opts: Partial<Parameters<typeof llmsOutputs>[2]> = {},
) => llmsOutputs(site, copies, { exclude: [], ...opts });

const pages = {
  '/': page('Example', 'The example site.'),
  '/about': page('About | Example'),
  '/blog': page('Blog | Example', 'All\n  posts.'),
  '/blog/a': page('Post A | Example', 'First.'),
  '/blog/b': page('Post B | Example'),
};

describe('llmsOutputs', () => {
  it('generated llms.txt groups by top-level section', () => {
    const site = siteFixture(pages);
    const { copies } = markdownCopies(site, [], { fromHtml: true });
    const out = outputs(
      site,
      copies.filter((copy) => copy.path !== '/about'),
      { siteName: 'Example' },
    );
    expect(out.get('llms.txt')).toBe(
      [
        '# Example',
        '> The example site.',
        '## Blog',
        [
          '- [Blog](https://example.com/blog.md): All posts.',
          '- [Post A](https://example.com/blog/a.md): First.',
          '- [Post B](https://example.com/blog/b.md)',
        ].join('\n'),
        '## Pages',
        '- [About](https://example.com/about)\n',
      ].join('\n\n'),
    );
  });

  it('names a section without a page of its own after the segment', () => {
    const site = siteFixture({ '/docs/a': page('A') });
    expect(outputs(site).get('llms.txt')).toBe(
      '# example.com\n\n## Docs\n\n- [A](https://example.com/docs/a.md)\n',
    );
  });

  it('links encoded paths under the base, and a twin already in the build', () => {
    const site = siteFixture(
      { '/blog/café/': page('Café'), '/about/': page('About') },
      {
        base: '/docs',
        trailingSlash: 'always',
        files: new Set(['about/index.md']),
      },
    );
    const txt = outputs(site).get('llms.txt');
    expect(txt).toContain('(https://example.com/docs/blog/caf%C3%A9.md)');
    expect(txt).toContain('(https://example.com/docs/about/index.md)');
    expect(outputs(site, []).get('llms.txt')).toContain(
      '(https://example.com/docs/blog/caf%C3%A9/)',
    );
  });

  const special = {
    ...pages,
    '/404': page('Missing'),
    '/hidden': page('Hidden', '', NOINDEX),
    '/wp-admin': page('Admin'),
    '/wp-admin/x': page('Admin X'),
    '/wp-administrator': page('Administrator'),
  };

  it('leaves out the 404, noindex pages and excluded paths', () => {
    const out = outputs(siteFixture(special), undefined, {
      exclude: ['/wp-admin'],
    });
    for (const text of out.values()) {
      expect(text).not.toMatch(/404|hidden|wp-admin(?!istrator)/);
      expect(text).toContain('/wp-administrator');
    }
    expect(out.size).toBe(2);
  });

  it('leaves out redirect stubs and copies of another page', () => {
    const out = outputs(
      siteFixture({
        '/old': page(
          'Redirecting',
          '',
          '<meta http-equiv="refresh" content="0;url=/new">',
        ),
        '/dup': page('Dup', '', '<link rel="canonical" href="/new">'),
        '/new': page('New'),
      }),
    );
    for (const text of out.values()) expect(text).not.toMatch(/old|dup/);
  });

  it('llms-full.txt has the copies without a page, last', () => {
    const site = siteFixture({ '/blog/z': page('Z') });
    const extra = (path: string): MarkdownCopy => ({
      path,
      file: `${path.slice(1)}.md`,
      body: `---\ntitle: On ${path}\n---\n\nBody\n`,
      source: 'adapter',
    });
    const full = outputs(
      site,
      [extra('/blog/a'), ...copiesOf(site), extra('/admin/x')],
      { exclude: ['/admin'] },
    ).get('llms-full.txt');
    expect(full?.match(/^# .*\n.*$/gm)).toEqual([
      '# Z\nhttps://example.com/blog/z',
      '# On /blog/a\nhttps://example.com/blog/a',
    ]);
  });

  it('filters an llms.ts source the same way', () => {
    const link = (url: string) => ({ title: url, url });
    const source: MetadataRoute.Llms = {
      title: 'Mine',
      summary: 'Hand-written.',
      sections: [
        {
          title: 'Main',
          links: [
            link('/blog/a'),
            { ...link('https://example.com/wp-admin/x'), notes: 'No' },
            link('/404'),
            link('/hidden'),
            link('/wp-admin.md'),
            link('/feed.xml'),
            link('https://other.example/404'),
          ],
        },
        { title: 'Admin', links: [link('/wp-admin/')] },
      ],
    };
    const site = siteFixture(special);
    const out = outputs(site, undefined, { exclude: ['/wp-admin'], source });
    expect(out.get('llms.txt')).toBe(
      '# Mine\n\n> Hand-written.\n\n## Main\n\n- [/blog/a](https://example.com/blog/a)\n- [/feed.xml](https://example.com/feed.xml)\n- [https://other.example/404](https://other.example/404)\n',
    );
    expect(source.sections).toHaveLength(2);
  });

  it('llms-full.txt follows the same order and is omitted without copies', () => {
    const site = siteFixture(pages);
    const full = outputs(site).get('llms-full.txt') ?? '';
    expect(full.match(/^https:.*$/gm)).toEqual([
      'https://example.com/',
      'https://example.com/blog',
      'https://example.com/blog/a',
      'https://example.com/blog/b',
      'https://example.com/about',
    ]);
    expect([...outputs(site, []).keys()]).toEqual(['llms.txt']);
  });

  it('llms-full.txt has no frontmatter', () => {
    const site = siteFixture({ '/blog/a': page('A | Example') });
    const copy = (body: string): MarkdownCopy[] => [
      { path: '/blog/a', file: 'blog/a.md', body, source: 'adapter' },
    ];
    expect(
      outputs(site, copy('---\ntitle: Post\nurl: /blog/a\n---\n\nBody\n')).get(
        'llms-full.txt',
      ),
    ).toBe('# Post\nhttps://example.com/blog/a\n\nBody\n');
    expect(
      outputs(site, copy('Body\n'), { siteName: 'Example' }).get(
        'llms-full.txt',
      ),
    ).toBe('# A\nhttps://example.com/blog/a\n\nBody\n');
  });
});
