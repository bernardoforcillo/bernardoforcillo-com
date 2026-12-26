import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATEGORY_HUBS, findGuideOf } from './hubs';

const blogRoot = path.resolve(import.meta.dirname, '../../content/blog');
const categories = readdirSync(blogRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);

const words = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

describe('CATEGORY_HUBS', () => {
  it('describes every blog category', () => {
    expect(Object.keys(CATEGORY_HUBS).sort()).toEqual([...categories].sort());
  });

  for (const [category, hub] of Object.entries(CATEGORY_HUBS)) {
    describe(category, () => {
      it('lists only posts that exist in the category', () => {
        for (const group of hub.groups) {
          for (const slug of group.posts) {
            expect(
              existsSync(path.join(blogRoot, category, `${slug}.md`)),
              `${category}/${slug}.md`,
            ).toBe(true);
          }
        }
      });

      it('has a substantive introduction (300 to 600 words)', () => {
        const count = words(hub.intro.join(' '));
        expect(count).toBeGreaterThanOrEqual(300);
        expect(count).toBeLessThanOrEqual(600);
      });

      it('keeps the meta description within what search results show', () => {
        expect(hub.description.length).toBeGreaterThanOrEqual(70);
        expect(hub.description.length).toBeLessThanOrEqual(170);
      });

      it('keeps the title short enough for the site template', () => {
        // ' - Bernardo Forcillo' adds 20 characters.
        expect(hub.title.length + 20).toBeLessThanOrEqual(75);
      });
    });
  }
});

describe('findGuideOf', () => {
  it('returns the hub for a post one of its groups lists', () => {
    expect(findGuideOf('security', 'cra-field-guide')?.heading).toBe(
      'CRA security engineering',
    );
  });

  it('returns nothing for a post outside every group', () => {
    expect(findGuideOf('engineering', 'hello-world')).toBeUndefined();
    expect(findGuideOf('nope', 'cra-field-guide')).toBeUndefined();
  });
});
