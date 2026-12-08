import { describe, expect, it } from 'vitest';
import { LatestWritingSection } from '../latest-writing-section';
import { FeaturedWorkSection } from '.';

describe('home sections with no content', () => {
  it('FeaturedWorkSection renders nothing for no projects', () => {
    expect(FeaturedWorkSection({ projects: [] })).toBeNull();
  });

  it('LatestWritingSection renders nothing for no items', () => {
    expect(LatestWritingSection({ items: [] })).toBeNull();
  });
});
