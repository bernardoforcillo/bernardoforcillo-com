import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRootRoute, createRoute } from '@tanstack/react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { enumerateRoutes } from '../tanstack/routes';
import {
  INPUTS_FILE,
  collectManifestInputs,
  readManifestInputs,
} from './collect';
import type { ManifestInputs } from './collect';

const siteUrl = 'https://example.com';

function makeTemplates() {
  const root = createRootRoute();
  const layout = createRoute({ getParentRoute: () => root, id: '_default' });
  const about = createRoute({ getParentRoute: () => layout, path: '/about' });
  const blog = createRoute({ getParentRoute: () => layout, path: '/blog/' });
  const post = createRoute({
    getParentRoute: () => layout,
    path: '/blog/$postId',
  });
  return enumerateRoutes(
    root.addChildren([layout.addChildren([about, blog, post])]),
  );
}

async function ok(
  args: Parameters<typeof collectManifestInputs>[0],
): Promise<ManifestInputs> {
  const result = await collectManifestInputs(args);
  if ('skipped' in result) throw new Error(result.skipped);
  return result;
}

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe('collectManifestInputs', () => {
  it('fills origin, defaults and templates', async () => {
    const inputs = await ok({
      siteUrl: `${siteUrl}/`,
      templates: await makeTemplates(),
    });
    expect(inputs.origin).toBe(siteUrl);
    expect(inputs.options).toEqual({
      trailingSlash: 'never',
      aliasHosts: [],
      precompress: true,
    });
    expect(inputs.templates.map((t) => t.path).sort()).toEqual([
      '/about',
      '/blog/',
      '/blog/$postId',
    ]);
    expect(inputs.redirects).toEqual([]);
    expect(inputs.lastmod).toEqual({});
    expect(inputs.sitemap).toEqual({});
  });

  it('keeps every field of the sitemap entries, non-routes included', async () => {
    const alternates = { languages: { it: `${siteUrl}/it/about` } };
    const inputs = await ok({
      siteUrl,
      templates: await makeTemplates(),
      sitemap: [
        {
          url: `${siteUrl}/about/`,
          lastModified: new Date('2026-01-02T00:00:00Z'),
          changeFrequency: 'weekly',
          priority: 0,
          alternates,
        },
        { url: `${siteUrl}/files/cv.pdf`, priority: 0.3 },
        { url: `${siteUrl}/search?q=a`, changeFrequency: 'daily' },
        { url: 'https://other.example/x', lastModified: '2026-04-01' },
        { url: `${siteUrl}/about#team`, priority: 1 },
      ],
    });
    expect(inputs.sitemap).toEqual({
      '/about': {
        url: `${siteUrl}/about/`,
        lastModified: '2026-01-02T00:00:00.000Z',
        changeFrequency: 'weekly',
        priority: 0,
        alternates,
      },
      '/files/cv.pdf': { url: `${siteUrl}/files/cv.pdf`, priority: 0.3 },
      '/search?q=a': {
        url: `${siteUrl}/search?q=a`,
        changeFrequency: 'daily',
      },
      'https://other.example/x': {
        url: 'https://other.example/x',
        lastModified: '2026-04-01',
      },
    });
    expect(inputs.lastmod).toEqual({ '/about': '2026-01-02T00:00:00.000Z' });
    expect(JSON.parse(JSON.stringify(inputs.sitemap))).toEqual(inputs.sitemap);
  });

  it.each([
    'https://www.example.com',
    'www.example.com:443',
    'www.example.com/',
    'user@example.com',
    'a..b',
    '',
  ])('rejects the alias host %j', async (host) => {
    await expect(
      ok({ siteUrl, options: { aliasHosts: [host] } }),
    ).rejects.toThrow(/aliasHosts.*bare hostname/);
  });

  it('accepts bare alias hosts, with or without the trailing dot', async () => {
    const aliasHosts = ['WWW.example.com.', 'xn--caff-8oa.example', 'my_host'];
    const inputs = await ok({ siteUrl, options: { aliasHosts } });
    expect(inputs.options.aliasHosts).toEqual(aliasHosts);
  });

  it.each(['sometimes', ''])('rejects trailingSlash %j', async (value) => {
    await expect(
      ok({ siteUrl, options: { trailingSlash: value as never } }),
    ).rejects.toThrow(/trailingSlash.*never, always or ignore/);
  });

  it('manifest: lastmod from sitemap convention', async () => {
    const inputs = await ok({
      siteUrl,
      sitemap: [
        { url: siteUrl, lastModified: '2026-01-01' },
        {
          url: `${siteUrl}/blog/`,
          lastModified: new Date('2026-02-03T04:05:06Z'),
        },
        { url: `${siteUrl}/caff%C3%A8`, lastModified: '2026-03-01' },
        { url: '/relative', lastModified: '2026-03-02T10:00:00+01:00' },
        { url: `${siteUrl}/about` },
        { url: 'https://other.example/x', lastModified: '2026-04-01' },
        { url: 'https://www.example.com/aliased', lastModified: '2026-04-02' },
      ],
      options: {
        aliasHosts: ['www.example.com'],
        staticLastmod: '2025-12-01',
      },
    });
    expect(inputs.lastmod).toEqual({
      '/': '2026-01-01',
      '/blog': '2026-02-03T04:05:06.000Z',
      '/caffè': '2026-03-01',
      '/relative': '2026-03-02T10:00:00+01:00',
      '/aliased': '2026-04-02',
    });
    // Kept apart: it ranks below the children's maximum, computed at finalize.
    expect(inputs.options.staticLastmod).toBe('2025-12-01');
  });

  it('rejects a lastmod the server would refuse', async () => {
    for (const lastModified of ['yesterday', '2026-13-40', new Date('x')]) {
      await expect(
        ok({ siteUrl, sitemap: [{ url: `${siteUrl}/a`, lastModified }] }),
      ).rejects.toThrow(/lastModified.*\/a/);
    }
    await expect(
      ok({ siteUrl, options: { staticLastmod: '2026-01-01T00:00:00Z' } }),
    ).rejects.toThrow(/staticLastmod/);
  });

  it('manifest: redirects from function', async () => {
    const inputs = await ok({
      siteUrl,
      options: {
        redirects: async () => [
          { from: '/old/', to: '/new//page/' },
          { from: '/docs/*rest', to: '/d/*rest?x=1#y', status: 308 },
          { from: '/u/:id', to: 'https://other.example/u/:id' },
        ],
      },
    });
    expect(inputs.redirects).toEqual([
      { from: '/old', to: '/new/page', status: 301 },
      { from: '/docs/*rest', to: '/d/*rest?x=1#y', status: 308 },
      { from: '/u/:id', to: 'https://other.example/u/:id', status: 301 },
    ]);
  });

  it('normalizes redirects with "always", leaving a splat alone', async () => {
    const inputs = await ok({
      siteUrl,
      options: {
        trailingSlash: 'always',
        redirects: [{ from: '/a/*rest', to: '/b' }],
      },
    });
    expect(inputs.redirects).toEqual([
      { from: '/a/*rest', to: '/b/', status: 301 },
    ]);
  });

  it.each([
    [{ from: 'old', to: '/n' }, /from/],
    [{ from: '/a/*x/b', to: '/n' }, /from/],
    [{ from: '/a/:', to: '/n' }, /from/],
    [{ from: '/a', to: '//evil.example' }, /to/],
    [{ from: '/a', to: '/\\evil' }, /backslash/],
    [{ from: '/a', to: 'relative' }, /to/],
    [{ from: '/a', to: 'ftp://x' }, /to/],
    [{ from: '/a', to: '/b/:id' }, /id/],
    [{ from: '/a/:h', to: 'https://:h/x' }, /host/],
    [{ from: '/a', to: '/n', status: 302 as never }, /status/],
  ])('rejects the redirect %j', async (redirect, message) => {
    await expect(
      ok({ siteUrl, options: { redirects: [redirect] } }),
    ).rejects.toThrow(message);
  });

  it('rejects two redirects from the same normalized path', async () => {
    await expect(
      ok({
        siteUrl,
        options: {
          redirects: [
            { from: '/a', to: '/b' },
            { from: '/a/', to: '/c' },
          ],
        },
      }),
    ).rejects.toThrow(/duplicate.*"\/a"/i);
  });

  it.each([
    ['never', '/about/', '/about'],
    ['always', '/about', '/about/'],
    ['ignore', '/about/', '/about'],
    ['ignore', '/blog', '/blog/'],
  ] as const)(
    'manifest: redirect shadowing a route throws (%s, %s)',
    async (trailingSlash, from, conflict) => {
      await expect(
        ok({
          siteUrl,
          templates: await makeTemplates(),
          options: { trailingSlash, redirects: [{ from, to: '/x' }] },
        }),
      ).rejects.toThrow(new RegExp(`shadows the route "${conflict}"`));
    },
  );

  it('manifest: skipped with warning without siteUrl', async () => {
    const result = await collectManifestInputs({
      templates: await makeTemplates(),
    });
    expect(result).toEqual({ skipped: expect.stringMatching(/siteUrl/) });
  });

  it('skips a siteUrl that is not an origin, and manifest: false', async () => {
    for (const bad of ['https://example.com/docs', 'example.com', 'ftp://x']) {
      expect(await collectManifestInputs({ siteUrl: bad })).toEqual({
        skipped: expect.stringMatching(/origin/),
      });
    }
    expect(await collectManifestInputs({ siteUrl, options: false })).toEqual({
      skipped: expect.stringMatching(/false/),
    });
  });
});

describe('readManifestInputs', () => {
  it('round-trips the written JSON', async () => {
    const dist = mkdtempSync(join(tmpdir(), 'vite-seo-inputs-'));
    dirs.push(dist);
    const inputs = await ok({ siteUrl, templates: await makeTemplates() });
    mkdirSync(join(dist, '.vite-seo'));
    writeFileSync(join(dist, INPUTS_FILE), JSON.stringify(inputs));
    expect(await readManifestInputs(dist)).toEqual(
      JSON.parse(JSON.stringify(inputs)),
    );
  });

  it('names the file when it is missing', async () => {
    await expect(readManifestInputs(join(tmpdir(), 'nope'))).rejects.toThrow(
      /manifest-inputs\.json/,
    );
  });
});
