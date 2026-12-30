import { describe, expect, it } from 'vitest';
import type { ContentEntry } from '../types';
import { contentAdapterData, mergeAdapters } from './adapters';

const entry = (url: string, dates: Partial<ContentEntry>): ContentEntry => ({
  slug: url.slice(1),
  url,
  title: url,
  tags: [],
  body: '',
  file: `content${url}.md`,
  ...dates,
});

describe('adapters', () => {
  it('content adapter gives sources and content lastmod', () => {
    const files = new Map([
      ['a.md', { path: '/a', body: '# A' }],
      ['b/index.md', { path: '/b', body: '# B' }],
    ]);
    const data = contentAdapterData(files, [
      entry('/a', { date: '2026-01-01', updated: '2026-02-02' }),
      entry('/b', { date: '2026-01-01' }),
      entry('/c', {}),
    ]);
    expect(data).toEqual({
      markdown: [
        { path: '/a', body: '# A', file: 'a.md', from: 'content' },
        { path: '/b', body: '# B', file: 'b/index.md', from: 'content' },
      ],
      lastmod: { '/a': '2026-02-02', '/b': '2026-01-01' },
    });
  });

  it('mergeAdapters keeps the first lastmod', () => {
    const source = (path: string, from: string) => ({ path, body: '', from });
    expect(
      mergeAdapters([
        {
          name: 'one',
          data: {
            markdown: [source('/a', 'one')],
            lastmod: { '/a': '2026-01-01' },
          },
        },
        { name: 'none', data: {} },
        {
          name: 'two',
          data: {
            markdown: [source('/a', 'two')],
            lastmod: { '/a/': '2026-03-03', '/caf%C3%A9': '2026-04-04' },
          },
        },
      ]),
    ).toEqual({
      sources: [source('/a', 'one'), source('/a', 'two')],
      lastmod: { '/a': '2026-01-01', '/café': '2026-04-04' },
    });
  });

  it('mergeAdapters names the adapter of a wrong lastmod', () => {
    const data = { lastmod: { '/a': 'yesterday' } };
    expect(() => mergeAdapters([{ name: 'cms', data }])).toThrow(
      /adapter "cms".*"\/a".*"yesterday"/,
    );
  });
});
