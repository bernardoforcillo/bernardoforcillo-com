import { describe, expect, it } from 'vitest';
import { isAllowed, parseRobots } from './robots';

const allowed = (text: string, agent: string, path: string) =>
  isAllowed(parseRobots(text), agent, path);

describe('parseRobots', () => {
  it('groups consecutive agents and collects sitemaps', () => {
    const text = [
      '\uFEFF# comment',
      'Disallow: /before-any-group',
      'user-agent: a',
      'Sitemap: https://example.com/sitemap.xml',
      '',
      'User-Agent: b # trailing',
      'DISALLOW: /x',
      'Crawl-delay: 2',
      'Allow: /x/y',
      'User-agent: c',
      'Disallow:',
    ].join('\r\n');
    expect(parseRobots(text)).toEqual({
      groups: [
        { agents: ['a', 'b'], allow: ['/x/y'], disallow: ['/x'] },
        { agents: ['c'], allow: [], disallow: [] },
      ],
      sitemaps: ['https://example.com/sitemap.xml'],
    });
  });
});

describe('isAllowed', () => {
  const ai =
    'User-agent: *\nDisallow: /\n\nUser-agent: PerplexityBot\nAllow: /\n';

  it('uses the most specific group', () => {
    expect(allowed(ai, 'PerplexityBot', '/x')).toBe(true);
    expect(allowed(ai, 'perplexitybot', '/x')).toBe(true);
    expect(allowed(ai, 'GPTBot', '/x')).toBe(false);
  });

  it('allows everything for an empty Disallow and for no group', () => {
    expect(allowed('User-agent: *\nDisallow:\n', 'GPTBot', '/x')).toBe(true);
    expect(allowed('User-agent: a\nDisallow: /\n', 'GPTBot', '/x')).toBe(true);
    expect(allowed('', 'GPTBot', '/x')).toBe(true);
  });

  it('merges the groups of one agent', () => {
    const text =
      'User-agent: a\nDisallow: /x\nUser-agent: b\nDisallow: /\nUser-agent: a/1.0\nDisallow: /y\n';
    expect(allowed(text, 'a', '/x')).toBe(false);
    expect(allowed(text, 'a', '/y')).toBe(false);
    expect(allowed(text, 'a', '/z')).toBe(true);
  });

  it('matches whole product tokens, with Googlebot-* falling back', () => {
    const text =
      'User-agent: Claude\nDisallow: /\nUser-agent: Googlebot\nDisallow: /g\n';
    expect(allowed(text, 'Claude-SearchBot', '/x')).toBe(true);
    expect(allowed(text, 'Googlebot-News', '/g')).toBe(false);
  });

  it('takes the longest match, and allow on a tie', () => {
    const text = 'User-agent: *\nDisallow: /a\nAllow: /a/b\nDisallow: /a/b/c\n';
    expect(allowed(text, 'x', '/a')).toBe(false);
    expect(allowed(text, 'x', '/a/b')).toBe(true);
    expect(allowed(text, 'x', '/a/b/c')).toBe(false);
    expect(allowed('User-agent: *\nDisallow: /p\nAllow: /p', 'x', '/p')).toBe(
      true,
    );
  });

  it('reads * and $', () => {
    const text = 'User-agent: *\nDisallow: /*.php$\nDisallow: /a*/private\n';
    expect(allowed(text, 'x', '/i.php')).toBe(false);
    expect(allowed(text, 'x', '/i.php?q')).toBe(true);
    expect(allowed(text, 'x', '/i.php/x.php')).toBe(false);
    expect(allowed(text, 'x', '/abc/private/1')).toBe(false);
    expect(allowed(text, 'x', '/b/private')).toBe(true);
    expect(allowed('User-agent: *\nDisallow: /$', 'x', '/')).toBe(false);
    expect(allowed('User-agent: *\nDisallow: /$', 'x', '/a')).toBe(true);
  });

  it('compares encoded and unencoded paths alike', () => {
    const spaced = 'User-agent: *\nDisallow: /my%20page';
    expect(allowed(spaced, 'x', '/my page')).toBe(false);
    expect(allowed(spaced, 'x', '/my%20page')).toBe(false);
    for (const rule of ['/café', '/caf%c3%a9']) {
      const text = `User-agent: *\nDisallow: ${rule}`;
      expect(allowed(text, 'x', '/café')).toBe(false);
      expect(allowed(text, 'x', '/caf%C3%A9')).toBe(false);
    }
  });
});
