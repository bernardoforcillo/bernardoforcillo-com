import { describe, expect, it } from 'vitest';
import type { Site } from '../../core/site';
import { ALL_RULES, checkSite } from '../run';
import { correctPage, correctSite } from '../test-helpers';
import { indexingRules } from './indexing';

const NOINDEX = '<meta name="robots" content="noindex">';

const run = (site: Site) =>
  checkSite(site, indexingRules).findings.map((f) => [f.rule, f.page]);
const post = (parts: Parameters<typeof correctPage>[1]) =>
  run(correctSite({ '/blog/post': correctPage('/blog/post', parts) }));

describe('indexing rules', () => {
  it('passes on a correct page', () => {
    expect(run(correctSite())).toEqual([]);
    expect(checkSite(correctSite(), ALL_RULES).findings).toEqual([]);
  });

  it('canonical-missing fires without a canonical', () => {
    expect(post({ canonical: '' })).toEqual([
      ['canonical-missing', '/blog/post'],
    ]);
  });

  it('canonical-foreign-host is only a warning', () => {
    const site = correctSite({
      '/blog/post': correctPage('/blog/post', {
        canonical: 'https://other.example/blog/post',
      }),
    });
    const [finding] = checkSite(site, indexingRules).findings;
    expect(finding?.severity).toBe('warning');
  });

  it('canonical-foreign-host fires on another host', () => {
    expect(post({ canonical: 'https://other.example/blog/post' })).toEqual([
      ['canonical-foreign-host', '/blog/post'],
    ]);
  });

  it('canonical-not-found fires on a path that is no page', () => {
    expect(post({ canonical: 'https://example.com/gone' })).toEqual([
      ['canonical-not-found', '/blog/post'],
    ]);
  });

  it('canonical-not-found fires on a redirect source and on the 404', () => {
    const site = correctSite(
      {
        '/blog/post': correctPage('/blog/post', { canonical: '/old' }),
        '/': correctPage('/', { canonical: '/404' }),
      },
      { redirects: [{ from: '/old', to: '/blog/post' }] },
    );
    expect(run(site)).toEqual([
      ['canonical-not-found', '/'],
      ['canonical-not-found', '/blog/post'],
    ]);
  });

  it('canonical-not-found accepts the served .html file of a page', () => {
    const site = correctSite({
      '/guide/intro': correctPage('/guide/intro', {
        canonical: 'https://example.com/guide/intro.html',
      }),
    });
    const intro = site.byPath.get('/guide/intro');
    if (intro) intro.file = 'guide/intro.html';
    site.files.add('guide/intro.html');
    expect(run(site)).toEqual([]);
  });

  it('canonical-not-found accepts a dynamic route', () => {
    const site = correctSite(
      { '/blog/post': correctPage('/blog/post', { canonical: '/posts/42' }) },
      { dynamic: ['/posts/:id'] },
    );
    expect(run(site)).toEqual([]);
  });

  it('canonical-noindex fires when the target is noindex', () => {
    const site = correctSite({
      '/thin': correctPage('/thin', { head: NOINDEX }),
      '/blog/post': correctPage('/blog/post', { canonical: '/thin' }),
    });
    expect(run(site)).toEqual([['canonical-noindex', '/blog/post']]);
  });

  it('noindex-in-sitemap fires on a listed noindex page', () => {
    const site = correctSite({
      '/thin': correctPage('/thin', { head: NOINDEX }),
    });
    const thin = site.byPath.get('/thin');
    if (thin) thin.inSitemap = true;
    expect(run(site)).toEqual([['noindex-in-sitemap', '/thin']]);
  });

  it('home-noindex fires on a noindexed home', () => {
    const site = correctSite({ '/': correctPage('/', { head: NOINDEX }) });
    expect(run(site)).toEqual([['home-noindex', '/']]);
  });

  it('home-noindex ignores a home that redirects', () => {
    const refresh = '<meta http-equiv="refresh" content="0;url=/blog/post">';
    for (const parts of [
      { head: NOINDEX + refresh, canonical: '' },
      { head: NOINDEX, canonical: 'https://example.com/blog/post' },
    ]) {
      const site = correctSite({ '/': correctPage('/', parts) });
      expect(run(site)).toEqual([]);
    }
  });

  it('all-noindex fires once, on the site', () => {
    const site = correctSite({
      '/': correctPage('/', { head: NOINDEX }),
      '/blog/post': correctPage('/blog/post', { head: NOINDEX }),
    });
    expect(run(site)).toEqual([
      ['all-noindex', undefined],
      ['home-noindex', '/'],
    ]);
  });

  it('a deliberately noindexed page fires nothing', () => {
    const site = correctSite({
      '/wp-admin': correctPage('/wp-admin', { canonical: '', head: NOINDEX }),
    });
    expect(checkSite(site, ALL_RULES).findings).toEqual([]);
  });

  it('canonical to itself via alias host passes', () => {
    const site = correctSite(
      {
        '/blog/post': correctPage('/blog/post', {
          canonical: 'https://www.example.com/blog/post',
        }),
      },
      { aliasHosts: ['www.example.com'] },
    );
    expect(run(site)).toEqual([]);
  });

  it('accepts a relative canonical in a directory index', () => {
    expect(post({ canonical: './' })).toEqual([]);
  });
});
