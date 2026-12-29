import { describe, expect, it } from 'vitest';
import type { Site } from '../../core/site';
import { ALL_RULES, checkSite } from '../run';
import { correctPage, correctSite } from '../test-helpers';
import { linkRules } from './links';

const run = (site: Site) =>
  checkSite(site, linkRules).findings.map((f) => [f.rule, f.page]);

const links = (...hrefs: string[]) =>
  hrefs.map((href) => `<a href="${href}">link</a>`).join(' ');

/** The site with `hrefs` on the post, which also links home. */
const posting = (
  hrefs: string[],
  opts: Parameters<typeof correctSite>[1] = {},
  head = '',
) =>
  correctSite(
    {
      '/blog/post': correctPage('/blog/post', {
        head,
        body: links('https://example.com/', ...hrefs),
      }),
    },
    opts,
  );

describe('link rules', () => {
  it('passes on a correct page', () => {
    expect(run(correctSite())).toEqual([]);
    expect(checkSite(correctSite(), ALL_RULES).findings).toEqual([]);
  });

  it('link-broken fires once for each missing target', () => {
    const report = checkSite(
      posting(['/gone', '/gone', '/gone/', '/also-gone']),
      linkRules,
    );
    expect(report.findings.map((f) => [f.rule, f.page, f.message])).toEqual([
      ['link-broken', '/blog/post', 'broken link to /gone'],
      ['link-broken', '/blog/post', 'broken link to /also-gone'],
    ]);
  });

  it('link-redirect fires on a link to a redirect source', () => {
    const site = posting(['/old'], {
      redirects: [{ from: '/old', to: '/blog/post' }],
    });
    expect(run(site)).toEqual([['link-redirect', '/blog/post']]);
  });

  it('prefers a page to a redirect that differs by a slash', () => {
    const site = posting(['/blog/post/'], {
      redirects: [{ from: '/blog/post/', to: '/blog/post' }],
    });
    expect(run(site)).toEqual([]);
  });

  it('page-orphan takes a link to the .html file for a link to the page', () => {
    const site = correctSite({
      '/': correctPage('/', { body: links('/blog/post', '/guide/intro.html') }),
      '/guide/intro': correctPage('/guide/intro'),
    });
    const intro = site.byPath.get('/guide/intro');
    if (intro) intro.file = 'guide/intro.html';
    site.files = new Set(
      [...site.files].filter((f) => !f.startsWith('guide/')),
    );
    site.files.add('guide/intro.html');
    expect(run(site)).toEqual([]);
  });

  it('page-orphan fires on a page nothing links to or lists', () => {
    const site = correctSite({ '/alone': correctPage('/alone') });
    expect(run(site)).toEqual([['page-orphan', '/alone']]);
    const alone = site.byPath.get('/alone');
    if (alone) alone.inSitemap = true;
    expect(run(site)).toEqual([]);
  });

  it('a link to itself does not save an orphan', () => {
    const site = correctSite({
      '/alone': correctPage('/alone', { body: links('/alone') }),
    });
    expect(run(site)).toEqual([['page-orphan', '/alone']]);
  });

  it('link-broken ignores non-page and asset links', () => {
    const site = posting(
      [
        '#frag',
        '?q=1',
        'mailto:a@example.com',
        'tel:+39000',
        'javascript:void(0)',
        '//other.example/x',
        'https://other.example/x',
        '/assets/x.js',
        '/feed.xml',
        '/llms.txt',
        '/blog/post.md',
        '/cover.png',
        '',
      ],
      { files: new Set(['assets/x.js', 'feed.xml', 'llms.txt']) },
    );
    expect(run(site)).toEqual([]);
  });

  it('absolute own-origin and alias links are internal', () => {
    const site = posting(
      ['https://example.com/gone', 'https://www.example.com/lost'],
      { aliasHosts: ['www.example.com'] },
    );
    expect(run(site)).toEqual([
      ['link-broken', '/blog/post'],
      ['link-broken', '/blog/post'],
    ]);
  });

  it('a link to a page via trailing slash is not broken', () => {
    const site = posting(['/blog/post/', '/blog/post/index.html'], {
      trailingSlash: 'never',
    });
    expect(run(site)).toEqual([]);
  });

  it('accepts relative links of a directory index without a manifest', () => {
    expect(run(posting(['../../cover.png', '../post', './']))).toEqual([]);
    expect(run(posting(['post']))).toEqual([]);
  });

  it('resolves relative links against <base>', () => {
    const base = '<base href="/">';
    expect(run(posting(['blog/post', '#top'], {}, base))).toEqual([]);
    expect(run(posting(['gone'], {}, base))).toEqual([
      ['link-broken', '/blog/post'],
    ]);
  });

  it('config ignore skips paths under a prefix, by whole segments', () => {
    const site = posting(['/api', '/api/x', '/old/a', '/apix'], {
      redirects: [{ from: '/old/*rest', to: '/blog/post' }],
    });
    site.byPath.get('/')?.links.push({ href: '/api/y', text: 'y' });
    const post = site.byPath.get('/blog/post');
    if (post) post.canonical = '/api/post';
    const report = checkSite(site, ALL_RULES, { ignore: ['/api/', '/old'] });
    expect(report.findings.map((f) => f.message)).toEqual([
      'broken link to /apix',
    ]);
  });

  it('takes a file for what it is under a catch-all redirect', () => {
    const site = posting(['/feed.xml'], {
      files: new Set(['feed.xml']),
      redirects: [{ from: '/*rest', to: 'https://new.example/:rest' }],
    });
    expect(run(site)).toEqual([]);
  });

  it('link-broken fires on a link to the 404 page', () => {
    expect(run(posting(['/404']))).toEqual([['link-broken', '/blog/post']]);
  });
});
