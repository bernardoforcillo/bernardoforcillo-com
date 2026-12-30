import { describe, expect, it } from 'vitest';
import { agentsOf } from '../core/crawlers';
import { isAllowed, parseRobots } from '../core/robots';
import { DEFAULT_ROBOTS, robotsTxt } from './robots';

const SITEMAP = 'https://example.com/sitemap.xml';

describe('robotsTxt', () => {
  it('allows everything by default', () => {
    expect(robotsTxt(DEFAULT_ROBOTS, SITEMAP)).toBe(
      'User-agent: *\nAllow: /\n\nSitemap: https://example.com/sitemap.xml\n',
    );
    expect(robotsTxt(DEFAULT_ROBOTS)).toBe('User-agent: *\nAllow: /\n');
  });

  it('blocks training only', () => {
    const txt = robotsTxt({ ...DEFAULT_ROBOTS, aiTraining: false }, SITEMAP);
    expect(txt).toBe(
      `User-agent: *\nAllow: /\n\n${[
        'GPTBot',
        'Google-Extended',
        'ClaudeBot',
        'CCBot',
        'Applebot-Extended',
        'meta-externalagent',
      ]
        .map((agent) => `User-agent: ${agent}\n`)
        .join('')}Disallow: /\n\nSitemap: ${SITEMAP}\n`,
    );
    const robots = parseRobots(txt);
    expect(isAllowed(robots, 'GPTBot', '/x')).toBe(false);
    expect(isAllowed(robots, 'OAI-SearchBot', '/x')).toBe(true);
    expect(isAllowed(robots, 'Googlebot', '/x')).toBe(true);
  });

  it('blocks search but keeps AI search', () => {
    const robots = parseRobots(robotsTxt({ ...DEFAULT_ROBOTS, search: false }));
    expect(isAllowed(robots, 'Googlebot', '/x')).toBe(false);
    expect(isAllowed(robots, 'SomeBot', '/x')).toBe(false);
    for (const agent of [...agentsOf('aiSearch'), ...agentsOf('aiTraining')])
      expect(isAllowed(robots, agent, '/x'), agent).toBe(true);
  });
});
