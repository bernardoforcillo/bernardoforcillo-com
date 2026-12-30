import { describe, expect, it } from 'vitest';
import { stripSiteName } from './html';

describe('stripSiteName', () => {
  it('takes the site name off the end of a title', () => {
    for (const separator of ['|', '-', '–', '—'])
      expect(stripSiteName(`Blog ${separator} Example`, 'Example')).toBe(
        'Blog',
      );
  });

  it('leaves every other title as it is', () => {
    expect(stripSiteName('Example', 'Example')).toBe('Example');
    expect(stripSiteName('A | B', 'Example')).toBe('A | B');
    expect(stripSiteName('A | My Example', 'Example')).toBe('A | My Example');
    expect(stripSiteName('A | Example')).toBe('A | Example');
  });
});
