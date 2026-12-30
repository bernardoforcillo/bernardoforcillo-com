import { describe, expect, it } from 'vitest';
import {
  searchArticles,
  searchSnippet,
  searchTerms,
  splitAtTerms,
} from './article-search';

const article = (over: object) => ({
  title: 'Title',
  description: 'Description.',
  tags: [],
  content: '',
  ...over,
});

describe('article search', () => {
  it('needs every term, and puts title matches first', () => {
    const body = article({ content: 'An SBOM for a gateway' });
    const title = article({ title: 'SBOM of a gateway' });
    const other = article({ title: 'SBOM' });
    expect(
      searchArticles([body, title, other], searchTerms(' Gateway sbom ')),
    ).toEqual([title, body]);
  });

  it('shows the description when it already explains the match', () => {
    expect(searchSnippet(article({ content: 'x' }), ['descr'])).toBe(
      'Description.',
    );
  });

  it('shows the passage of the text otherwise, without markup', () => {
    const content = `${'word '.repeat(50)}\n\n## Keep\n\nSign the [**firmware**](/a) image. ${'word '.repeat(50)}`;
    const snippet = searchSnippet(article({ content }), ['firmware']);
    expect(snippet).toContain('Keep Sign the firmware image.');
    expect(snippet).toMatch(/^…\s.*\s…$/);
    expect(snippet.length).toBeLessThan(190);
  });

  it('falls back to the description for a match only in code or a table', () => {
    const content = '```sh\nsyft scan\n```\n\n| Tool |\n| --- |\n| Syft |';
    expect(searchSnippet(article({ content }), ['syft'])).toBe('Description.');
  });

  it('splits at the terms, special characters included', () => {
    expect(splitAtTerms('Use C++ and Go', ['c++', 'go'])).toEqual([
      'Use ',
      'C++',
      ' and ',
      'Go',
      '',
    ]);
    expect(splitAtTerms('Text', [])).toEqual(['Text']);
  });
});
