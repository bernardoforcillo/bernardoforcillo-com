import { describe, expect, it } from 'vitest';
import { isSitePath } from '../core/site';
import { checkSite } from './run';
import { siteFixture } from './test-helpers';
import type { Rule, Severity } from './types';

/** A rule that reports on each of `pages`; undefined is the site itself. */
const rule = (
  id: string,
  severity: Severity,
  pages: (string | undefined)[],
): Rule => ({
  id,
  severity,
  docs: `https://example.com/docs/${id}`,
  check: () =>
    pages.map((page) => ({
      ...(page !== undefined && { page }),
      message: `${id} failed`,
    })),
});

const html = (text = 'words') =>
  `<html><body><main>${text}</main></body></html>`;
const site = () => siteFixture({ '/b': html(), '/a': html(), '/': html() });

describe('checkSite', () => {
  it('checkSite applies severity overrides and off', () => {
    const rules = [
      rule('one', 'warning', ['/a']),
      rule('two', 'error', ['/a']),
    ];
    const report = checkSite(site(), rules, {
      rules: { one: 'error', two: 'off' },
    });
    expect(report.findings).toEqual([
      {
        rule: 'one',
        severity: 'error',
        page: '/a',
        message: 'one failed',
        docs: 'https://example.com/docs/one',
      },
    ]);
  });

  it('passes the config with its defaults to the rules', () => {
    const seen: unknown[] = [];
    const spy: Rule = {
      ...rule('spy', 'warning', []),
      check: (_, config) => {
        seen.push(config);
        return [];
      },
    };
    checkSite(site(), [spy]);
    checkSite(site(), [spy], { titleMaxLength: 60, thinWords: 10 });
    expect(seen).toEqual([
      { rules: {}, titleMaxLength: 70, thinWords: 200, ignore: [] },
      { rules: {}, titleMaxLength: 60, thinWords: 10, ignore: [] },
    ]);
  });

  it('checkSite sorts findings by page then rule', () => {
    const report = checkSite(site(), [
      rule('z', 'warning', ['/b', '/a', undefined]),
      rule('a', 'warning', ['/b', '/a']),
    ]);
    expect(report.findings.map((f) => [f.page, f.rule])).toEqual([
      [undefined, 'z'],
      ['/a', 'a'],
      ['/a', 'z'],
      ['/b', 'a'],
      ['/b', 'z'],
    ]);
  });

  it('checkSite scores pages', () => {
    const report = checkSite(site(), [
      rule('e', 'error', ['/b']),
      rule('w1', 'warning', ['/b']),
      rule('w2', 'warning', ['/b']),
    ]);
    expect(report.scores).toEqual([
      { page: '/b', score: 65 },
      { page: '/', score: 100 },
      { page: '/a', score: 100 },
    ]);
  });

  it('never scores below zero', () => {
    const report = checkSite(
      site(),
      ['1', '2', '3', '4', '5'].map((id) => rule(id, 'error', ['/a'])),
    );
    expect(report.scores[0]).toEqual({ page: '/a', score: 0 });
  });

  it('checkSite reports an SPA shell once', () => {
    const shell = '<html><body><div id="root"></div></body></html>';
    const spa = siteFixture({ '/': shell, '/a': shell, '/404': html() });
    const report = checkSite(spa, [
      rule('page-rule', 'error', ['/', '/a']),
      rule('site-rule', 'error', [undefined]),
    ]);
    expect(report.findings.map((f) => f.rule)).toEqual([
      'no-prerendered-pages',
      'site-rule',
    ]);
    expect(report.findings[0]).toEqual({
      rule: 'no-prerendered-pages',
      severity: 'warning',
      message: 'no prerendered pages; page rules skipped',
      docs: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics',
    });
  });

  it('warns on a build with no page at all', () => {
    const report = checkSite(siteFixture({}), []);
    expect(report.findings.map((f) => f.rule)).toEqual([
      'no-prerendered-pages',
    ]);
  });

  it('gives an SPA shell no scores', () => {
    const shell = '<html><body><div id="root"></div></body></html>';
    const spa = siteFixture({ '/': shell, '/a': shell });
    expect(checkSite(spa, []).scores).toEqual([]);
  });

  it('runs page rules when one page has text', () => {
    const mixed = siteFixture({ '/': html(''), '/a': html() });
    const report = checkSite(mixed, [rule('r', 'warning', ['/a'])]);
    expect(report.findings.map((f) => f.rule)).toEqual(['r']);
  });

  it('checkSite counts errors and warnings', () => {
    const report = checkSite(site(), [
      rule('e', 'error', ['/a', undefined]),
      rule('w', 'warning', ['/a', '/b', '/']),
    ]);
    expect(report).toMatchObject({ errors: 2, warnings: 3 });
  });
});

describe('siteFixture', () => {
  it('builds a site whose pages are files of the build', () => {
    const fixture = siteFixture(
      { '/b': html(), '/': html(), '/404': html() },
      { files: new Set(['logo.png']) },
    );
    expect(fixture.origin).toBe('https://example.com');
    expect(fixture.pages.map((p) => [p.path, p.file, p.notFound])).toEqual([
      ['/', 'index.html', false],
      ['/404', '404.html', true],
      ['/b', 'b/index.html', false],
    ]);
    expect([...fixture.files].sort()).toEqual([
      '404.html',
      'b/index.html',
      'index.html',
      'logo.png',
    ]);
    expect(fixture.byPath.get('/b')).toBe(fixture.pages[2]);
    expect(isSitePath(fixture, '/logo.png')).toBe(true);
  });

  it('keeps the 404 page under trailingSlash always', () => {
    const fixture = siteFixture(
      { '/404': html() },
      { trailingSlash: 'always' },
    );
    expect(fixture.pages.map((p) => [p.path, p.file, p.notFound])).toEqual([
      ['/404/', '404.html', true],
    ]);
  });
});
