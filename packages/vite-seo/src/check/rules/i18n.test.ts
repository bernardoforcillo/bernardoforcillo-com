import { describe, expect, it } from 'vitest';
import type { Site } from '../../core/site';
import { ALL_RULES, checkSite } from '../run';
import { correctPage, correctSite } from '../test-helpers';
import { i18nRules } from './i18n';

const run = (site: Site) =>
  checkSite(site, i18nRules).findings.map((f) => [f.rule, f.page]);

const alternates = (codes: Record<string, string>) =>
  Object.entries(codes)
    .map(
      ([lang, href]) =>
        `<link rel="alternate" hreflang="${lang}" href="https://example.com${href}">`,
    )
    .join('');

/** A home in English and one in Italian, with these alternates. */
const translated = (en: Record<string, string>, it = en) =>
  correctSite(
    {
      '/': correctPage('/', {
        head: alternates(en),
        body: '<a href="/it">Italiano</a> <a href="/blog/post">The post</a>',
      }),
      '/it': correctPage('/it', { head: alternates(it) }),
    },
    { files: new Set(['it.md']) },
  );
const BOTH = { en: '/', 'it-IT': '/it', 'x-default': '/' };

describe('i18n rules', () => {
  it('passes on a correct page', () => {
    expect(run(translated(BOTH))).toEqual([]);
    expect(checkSite(translated(BOTH), ALL_RULES).findings).toEqual([]);
  });

  it('hreflang-invalid fires on a code that is no BCP 47 tag', () => {
    const site = translated({ ...BOTH, en_US: '/', 'zh-Hant-TW': '/' });
    expect(run(site)).toEqual([
      ['hreflang-invalid', '/'],
      ['hreflang-invalid', '/it'],
    ]);
  });

  it('hreflang-no-return fires when the alternate does not link back', () => {
    const site = translated(BOTH, { 'it-IT': '/it' });
    expect(run(site)).toEqual([['hreflang-no-return', '/']]);
  });

  it('hreflang-no-return ignores alternates outside the build', () => {
    const codes = { ...BOTH, fr: '/fr' };
    const site = translated(codes);
    site.pages[0]?.hreflang.push({ lang: 'de', href: 'https://de.example/' });
    expect(run(site)).toEqual([]);
  });

  it('hreflang-no-return ignores an x-default that redirects', () => {
    const codes = { en: '/en', it: '/it', 'x-default': '/' };
    const site = correctSite(
      {
        '/': correctPage('/', {
          head: '<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=/en">',
          canonical: 'https://example.com/en',
        }),
        '/en': correctPage('/en', {
          head: alternates(codes),
          body: '<a href="/it">Italiano</a> <a href="/blog/post">Post</a>',
        }),
        '/it': correctPage('/it', { head: alternates(codes) }),
      },
      { files: new Set(['en.md', 'it.md']) },
    );
    expect(run(site)).toEqual([]);
  });

  it('hreflang-no-x-default fires with two languages', () => {
    const codes = { en: '/', it: '/it' };
    expect(run(translated(codes))).toEqual([
      ['hreflang-no-x-default', '/'],
      ['hreflang-no-x-default', '/it'],
    ]);
  });
});
