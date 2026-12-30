import { expect, it } from 'vitest';
import type { Hashes } from '../generate/hashes';
import { compareHashes, parseHashes } from './changes';

const hashes = (
  pages: Record<string, string>,
  site = 'https://example.com/repo',
): Hashes => ({ version: 1, site, algorithm: 'sha256', pages });

it('compares two releases', () => {
  expect(
    compareHashes(
      hashes({ '/a': '1', '/b': '1', '/c': '1' }),
      hashes({ '/a': '1', '/b': '2', '/d': '1' }),
    ),
  ).toEqual({
    added: ['https://example.com/repo/d'],
    changed: ['https://example.com/repo/b'],
    removed: ['https://example.com/repo/c'],
  });
});

it('reads a hashes file, whatever else it holds', () => {
  const own = hashes({ '/': 'x' });
  const text = JSON.stringify({ ...own, more: true });
  expect(parseHashes(text, 'x.json')).toMatchObject(own);
});

it('refuses what is not a hashes file', () => {
  const good = hashes({ '/': 'x' });
  for (const value of [
    '<!doctype html><title>Home</title>',
    '{}',
    'null',
    { ...good, version: 2 },
    { ...good, algorithm: 'md5' },
    { ...good, site: 'ftp://x' },
    { ...good, site: 'x' },
    { ...good, pages: ['x'] },
    { ...good, pages: [] },
    { ...good, pages: { '/': 1 } },
    { ...good, pages: { 'evil.example': 'x' } },
  ]) {
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    expect(() => parseHashes(text, 'old.json'), text).toThrow(
      'vite-seo: old.json is not a vite-seo.hashes.json of version 1',
    );
  }
});
