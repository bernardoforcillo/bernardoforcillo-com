import { describe, expect, it } from 'vitest';
import { contentFromPath, toDataLayerEntry } from './analytics';

describe('contentFromPath', () => {
  it.each([
    ['/', { content_type: 'home' }],
    ['/blog', { content_type: 'blog' }],
    ['/blog/', { content_type: 'blog' }],
    ['/blog/categories', { content_type: 'blog' }],
    [
      '/blog/security',
      { content_type: 'blog_category', content_category: 'security' },
    ],
    [
      '/blog/security/cra-sbom-requirements',
      {
        content_type: 'blog_post',
        content_category: 'security',
        content_slug: 'cra-sbom-requirements',
      },
    ],
    ['/notes', { content_type: 'notes' }],
    ['/notes/some-note', { content_type: 'note', content_slug: 'some-note' }],
    ['/projects', { content_type: 'projects' }],
    ['/projects/ganiga', { content_type: 'project', content_slug: 'ganiga' }],
    ['/about', { content_type: 'page' }],
    ['/policies/privacy-policy', { content_type: 'page' }],
  ])('classifies %s', (pathname, expected) => {
    expect(contentFromPath(pathname)).toEqual(expected);
  });
});

describe('toDataLayerEntry', () => {
  it('sets every known key, so earlier pushes cannot leak into this one', () => {
    const entry = toDataLayerEntry('page_view', {
      page_path: '/blog',
      content_type: 'blog',
    });
    expect(entry).toEqual({
      event: 'page_view',
      page_location: undefined,
      page_path: '/blog',
      page_title: undefined,
      content_type: 'blog',
      content_category: undefined,
      content_slug: undefined,
      link_location: undefined,
      engaged_seconds: undefined,
    });
    expect(Object.keys(entry)).toContain('link_location');
  });

  it('drops parameters that are not part of the GA4 schema', () => {
    const entry = toDataLayerEntry('contact_click', {
      link_location: 'home_cta',
      unexpected: 'x',
    });
    expect(entry).not.toHaveProperty('unexpected');
    expect(entry.link_location).toBe('home_cta');
  });
});
