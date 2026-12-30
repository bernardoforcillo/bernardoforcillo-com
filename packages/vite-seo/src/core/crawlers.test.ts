import { describe, expect, it } from 'vitest';
import { CRAWLERS, CRAWLERS_VERSION, agentsOf } from './crawlers';

describe('crawlers', () => {
  it('every crawler has an https source and a known category', () => {
    expect(CRAWLERS_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(CRAWLERS).toHaveLength(15);
    for (const { agent, category, owner, source } of CRAWLERS) {
      expect(new URL(source).protocol, agent).toBe('https:');
      expect(['search', 'aiSearch', 'aiTraining'], agent).toContain(category);
      expect(owner, agent).not.toBe('');
    }
    expect(new Set(CRAWLERS.map((c) => c.agent)).size).toBe(CRAWLERS.length);
  });

  it('agentsOf lists a category in the order of the data', () => {
    expect(agentsOf('aiSearch')).toEqual([
      'OAI-SearchBot',
      'ChatGPT-User',
      'PerplexityBot',
      'Claude-SearchBot',
      'Claude-User',
    ]);
  });
});
