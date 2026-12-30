import { describe, expect, it } from 'vitest';
import { siteFixture } from '../check/test-helpers';
import { HASHES_FILE, hashesJson } from './hashes';

const page = (title: string, text: string) =>
  `<html><head><title>${title}</title></head><body><nav>${title}</nav><main><p>${text}</p></main></body></html>`;

const hashes = (title: string, text: string) =>
  hashesJson(
    siteFixture({ '/b': page('B', 'b'), '/a': page(title, text) }).pages,
  );

describe('hashesJson', () => {
  it('hashesJson is stable and changes with the main text only', () => {
    expect(HASHES_FILE).toBe('vite-seo.hashes.json');
    const json = hashes('A', 'abc');
    // The SHA-256 of "abc" and of "b".
    expect(json).toBe(`{
  "version": 1,
  "algorithm": "sha256",
  "pages": {
    "/a": "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    "/b": "3e23e8160039594a33894f6564e1b1348bbd7a0088d42c4acb73eeaed59c009d"
  }
}
`);
    expect(hashes('New title', 'abc')).toBe(json);
    expect(hashes('A', 'abcd')).not.toBe(json);
  });

  it('sorts the pages it is given', () => {
    const { pages } = siteFixture({
      '/b': page('B', 'b'),
      '/a': page('A', ''),
    });
    expect(hashesJson([...pages].reverse())).toBe(hashesJson(pages));
  });
});
