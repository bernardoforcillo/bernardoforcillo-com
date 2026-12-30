import { describe, expect, it } from 'vitest';
import { formatDay, groupByDay } from './group-by-day';

describe('groupByDay', () => {
  it('keeps the order and separates the same day of different years', () => {
    const groups = groupByDay([
      { date: '2026-12-16', id: 'a' },
      { date: '2026-12-16', id: 'b' },
      { date: '2025-12-16', id: 'c' },
    ]);
    expect(groups.map((group) => group.date)).toEqual([
      '2026-12-16',
      '2025-12-16',
    ]);
    expect(groups[0]?.items.map((item) => item.id)).toEqual(['a', 'b']);
  });

  it('reads dates in UTC, so the first of a month stays in it', () => {
    expect(formatDay('2026-12-01')).toBe('Dec 1, 2026');
  });
});
