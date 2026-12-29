import { describe, expect, it } from 'vitest';
import { formatDay, groupByMonth } from './group-by-month';

describe('groupByMonth', () => {
  it('keeps the order and separates the same month of different years', () => {
    const groups = groupByMonth([
      { date: '2026-12-16', id: 'a' },
      { date: '2026-12-01', id: 'b' },
      { date: '2025-12-31', id: 'c' },
    ]);
    expect(groups.map((group) => group.label)).toEqual([
      'December 2026',
      'December 2025',
    ]);
    expect(groups[0]?.items.map((item) => item.id)).toEqual(['a', 'b']);
  });

  it('reads dates in UTC, so the first of a month stays in it', () => {
    expect(groupByMonth([{ date: '2026-12-01' }])[0]?.key).toBe('2026-12');
    expect(formatDay('2026-12-01')).toBe('Dec 1');
  });
});
