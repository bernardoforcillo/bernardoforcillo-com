import { describe, expect, it } from 'vitest';
import { parseRobots } from '../../core/robots';
import type { Site } from '../../core/site';
import { ALL_RULES, checkSite } from '../run';
import { type PageParts, correctPage, correctSite } from '../test-helpers';
import { AI_SEARCH_AGENTS, geoRules } from './geo';

const run = (site: Site) =>
  checkSite(site, geoRules).findings.map((f) => [f.rule, f.page]);
const post = (parts: PageParts) =>
  run(correctSite({ '/blog/post': correctPage('/blog/post', parts) }));

const article = {
  '@type': 'Article',
  headline: 'H',
  datePublished: '2026-01-02',
  author: { '@type': 'Person', name: 'Ada' },
};

const robots = (...agents: string[]) =>
  parseRobots(
    `User-agent: *\nAllow: /\n\n${agents.map((a) => `User-agent: ${a}\n`).join('')}Disallow: /\n`,
  );

describe('geo rules', () => {
  it('passes on a correct page', () => {
    expect(run(correctSite())).toEqual([]);
    expect(checkSite(correctSite(), ALL_RULES).findings).toEqual([]);
  });

  it('markdown-missing fires without a markdown alternate', () => {
    expect(post({ markdown: '' })).toEqual([
      ['markdown-missing', '/blog/post'],
    ]);
  });

  it('markdown-missing takes the markdown alternate of the manifest', () => {
    const site = correctSite({
      '/blog/post': correctPage('/blog/post', { markdown: '' }),
    });
    const page = site.byPath.get('/blog/post');
    if (page) page.markdown = '/blog/post.md';
    expect(run(site)).toEqual([]);
  });

  it('markdown-missing fires when the alternate is not a file', () => {
    expect(post({ markdown: '/gone.md' })).toEqual([
      ['markdown-missing', '/blog/post'],
    ]);
  });

  it('thin-content fires under thinWords', () => {
    const site = correctSite();
    const page = site.byPath.get('/blog/post');
    if (page) page.wordCount = 199;
    expect(run(site)).toEqual([['thin-content', '/blog/post']]);
    if (page) page.wordCount = 200;
    expect(run(site)).toEqual([]);
  });

  it('article-no-date fires without any date', () => {
    const { datePublished: _, ...undated } = article;
    expect(post({ jsonLd: undated })).toEqual([
      ['article-no-date', '/blog/post'],
    ]);
  });

  it('article-no-date accepts the article:published_time meta', () => {
    const { datePublished: _, ...undated } = article;
    const head =
      '<meta property="article:published_time" content="2026-01-02">';
    expect(post({ jsonLd: undated, head })).toEqual([]);
  });

  it('article-no-date accepts a visible <time datetime>', () => {
    const { datePublished: _, ...undated } = article;
    const body = '<p>Posted <time datetime="2026-01-01">1 Jan</time></p>';
    expect(post({ jsonLd: undated, body })).toEqual([]);
  });

  it('article-no-author fires without an author', () => {
    const { author: _, ...anonymous } = article;
    expect(post({ jsonLd: anonymous })).toEqual([
      ['article-no-author', '/blog/post'],
    ]);
  });

  it('robots-blocks-ai-search fires when every agent is disallowed', () => {
    const site = correctSite({}, { robots: robots(...AI_SEARCH_AGENTS) });
    expect(run(site)).toEqual([['robots-blocks-ai-search', undefined]]);
    const some = robots(...AI_SEARCH_AGENTS.slice(1));
    expect(run(correctSite({}, { robots: some }))).toEqual([]);
  });

  it('robots-blocks-ai-search ignores a site that blocks only training bots', () => {
    const site = correctSite({}, { robots: robots('GPTBot', 'CCBot') });
    expect(run(site)).toEqual([]);
  });
});
