import { describe, expect, it } from 'vitest';
import { createSlugger, slugify } from './slug';

describe('slugify', () => {
  it('drops accents and joins words with hyphens', () => {
    expect(slugify('Modifica sostanziale (art. 3(30))')).toBe(
      'modifica-sostanziale-art-3-30',
    );
    expect(slugify('Città')).toBe('citta');
  });
});

describe('createSlugger', () => {
  it('numbers repeated headings', () => {
    const slug = createSlugger();
    expect([slug('Scope'), slug('Scope'), slug('Scope')]).toEqual([
      'scope',
      'scope-2',
      'scope-3',
    ]);
  });
});
