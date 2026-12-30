import { describe, expect, it } from 'vitest';
import { ALL_RULES, checkSite } from '../run';
import { correctPage, correctSite } from '../test-helpers';
import { headRules } from './head';

const found = (pages: Record<string, string>) =>
  checkSite(correctSite(pages), headRules).findings.map((f) => [
    f.rule,
    f.page,
  ]);
const post = (parts: Parameters<typeof correctPage>[1]) =>
  found({ '/blog/post': correctPage('/blog/post', parts) });

describe('head rules', () => {
  it('passes on a correct page', () => {
    expect(checkSite(correctSite(), headRules).findings).toEqual([]);
    expect(checkSite(correctSite(), ALL_RULES).findings).toEqual([]);
  });

  it('title-missing fires without a title', () => {
    expect(post({ title: '' })).toEqual([['title-missing', '/blog/post']]);
  });

  it('title-duplicate fires once on each page', () => {
    const same = (path: string) => correctPage(path, { title: 'Same' });
    expect(found({ '/': same('/'), '/blog/post': same('/blog/post') })).toEqual(
      [
        ['title-duplicate', '/'],
        ['title-duplicate', '/blog/post'],
      ],
    );
  });

  it('title-too-long fires over titleMaxLength', () => {
    expect(post({ title: 'x'.repeat(71) })).toEqual([
      ['title-too-long', '/blog/post'],
    ]);
    expect(post({ title: 'x'.repeat(70) })).toEqual([]);
  });

  it('description-missing fires without a description', () => {
    expect(post({ description: '' })).toEqual([
      ['description-missing', '/blog/post'],
    ]);
  });

  it('description-duplicate fires once on each page', () => {
    const same = (path: string) => correctPage(path, { description: 'Same' });
    expect(found({ '/': same('/'), '/blog/post': same('/blog/post') })).toEqual(
      [
        ['description-duplicate', '/'],
        ['description-duplicate', '/blog/post'],
      ],
    );
  });

  it('h1-missing fires without an h1', () => {
    expect(post({ h1: '' })).toEqual([['h1-missing', '/blog/post']]);
  });

  it('h1-multiple fires with two h1', () => {
    expect(post({ h1: '<h1>A</h1><h1>B</h1>' })).toEqual([
      ['h1-multiple', '/blog/post'],
    ]);
  });

  it('ignores noindex and 404 pages for duplicates', () => {
    const copy = (head: string) =>
      correctPage('/', { title: 'Same', description: 'Same', head });
    const noindex = '<meta name="robots" content="noindex">';
    expect(
      found({ '/': copy(''), '/copy': copy(noindex), '/404': copy('') }),
    ).toEqual([]);
  });

  it('ignores pages canonicalized to another page for duplicates', () => {
    const copy = (path: string, canonical: string) =>
      correctPage(path, { title: 'Same', description: 'Same', canonical });
    expect(
      found({
        '/blog/post': copy('/blog/post', 'https://example.com/blog/post'),
        '/tag/post': copy('/tag/post', 'https://example.com/blog/post'),
        '/syndicated': copy('/syndicated', 'https://other.example/post'),
      }),
    ).toEqual([]);
  });

  it('og-url-mismatch fires on a different og:url and passes on a correct page', () => {
    const og = (url: string) =>
      checkSite(
        correctSite({
          '/blog/post': correctPage('/blog/post', {
            head: `<meta property="og:url" content="${url}">`,
          }),
        }),
        headRules,
      ).findings.map((f) => [f.rule, f.page, f.message]);
    expect(og('https://example.com/')).toEqual([
      [
        'og-url-mismatch',
        '/blog/post',
        'og:url is https://example.com/ but the canonical is https://example.com/blog/post',
      ],
    ]);
    for (const url of ['https://example.com/blog/post', '/blog/post/'])
      expect(og(url)).toEqual([]);
    // Another site's URL is not this rule's to judge.
    expect(og('https://other.example/post')).toEqual([]);
  });
});
