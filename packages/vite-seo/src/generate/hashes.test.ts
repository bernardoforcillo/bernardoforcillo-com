import { describe, expect, it } from 'vitest';
import { siteFixture } from '../check/test-helpers';
import { HASHES_FILE, hashesJson } from './hashes';

const page = (title: string, text: string) =>
  `<html><head><title>${title}</title></head><body><nav>${title}</nav><main><p>${text}</p></main></body></html>`;

const hashes = (title: string, text: string) => {
  const site = siteFixture({ '/b': page('B', 'b'), '/a': page(title, text) });
  return hashesJson(site, site.pages);
};

describe('hashesJson', () => {
  it('hashesJson is stable and changes with the main text only', () => {
    expect(HASHES_FILE).toBe('vite-seo.hashes.json');
    const json = hashes('A', 'abc');
    // The SHA-256 of "abc" and of "b".
    expect(json).toBe(`{
  "version": 1,
  "site": "https://example.com",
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
    const site = siteFixture({
      '/b': page('B', 'b'),
      '/a': page('A', ''),
    });
    expect(hashesJson(site, [...site.pages].reverse())).toBe(
      hashesJson(site, site.pages),
    );
  });

  it('keys are encoded URL paths under the base', () => {
    const site = siteFixture(
      {
        '/': page('H', 'h'),
        '/blog/café': page('C', 'c'),
        '/a?b': page('Q', 'q'),
      },
      { base: '/repo' },
    );
    const json = JSON.parse(hashesJson(site, site.pages));
    expect(json.site).toBe('https://example.com/repo');
    expect(Object.keys(json.pages)).toEqual(['/', '/a%3Fb', '/blog/caf%C3%A9']);
  });

  it('keeps the final slash of the own canonical, without a manifest', () => {
    const canonical = (href: string) =>
      `<html><head><link rel="canonical" href="${href}"></head><body>x</body></html>`;
    const keys = (fromManifest: boolean) => {
      const site = siteFixture(
        {
          '/': canonical('https://example.com/repo/'),
          '/about': canonical('https://example.com/repo/about/'),
          '/b': canonical('https://example.com/repo/b'),
          '/copy': canonical('https://example.com/repo/about/'),
          '/relative': canonical('/repo/relative/?x'),
        },
        { base: '/repo', fromManifest },
      );
      return Object.keys(JSON.parse(hashesJson(site, site.pages)).pages);
    };
    expect(keys(false)).toEqual(['/', '/about/', '/b', '/copy', '/relative/']);
    // There `trailingSlash` says it, for the sitemap too.
    expect(keys(true)).toEqual(['/', '/about', '/b', '/copy', '/relative']);
  });
});
