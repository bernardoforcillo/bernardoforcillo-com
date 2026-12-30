import { cp, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020';
import { XMLParser } from 'fast-xml-parser';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { loadSite } from '../core/site';
import type { ManifestInputs } from './collect';
import { finalizeManifest, replaceFile } from './finalize';
import type { SiteRoute } from './types';

const fixture = fileURLToPath(new URL('__fixtures__/dist', import.meta.url));
const schema = JSON.parse(
  await readFile(
    new URL('../../schema/site-manifest.v2.schema.json', import.meta.url),
    'utf8',
  ),
);
const validate = new Ajv2020({ validateFormats: false }).compile(schema);

let dist: string;
let warnings: string[];

beforeEach(async () => {
  dist = await mkdtemp(join(tmpdir(), 'vite-seo-final-'));
  await cp(fixture, dist, { recursive: true });
  warnings = [];
});
afterEach(async () => {
  await rm(dist, { recursive: true, force: true });
});

const template = (path: string, dynamic = false) => ({ path, dynamic });

function inputs(
  over: Partial<ManifestInputs> = {},
  options: Partial<ManifestInputs['options']> = {},
): ManifestInputs {
  return {
    origin: 'https://example.com',
    options: {
      trailingSlash: 'never',
      aliasHosts: [],
      precompress: true,
      staticLastmod: '2026-01-10',
      ...options,
    },
    templates: [
      template('/'),
      template('/about'),
      template('/private'),
      template('/404'),
      template('/blog', true),
      { ...template('/blog/$category/$post', true) },
      template('/u/$id', true),
      template('/docs/$', true),
    ],
    lastmod: {
      '/blog/dev/first': '2026-03-01',
      '/blog/dev/second': '2026-05-20T10:00:00Z',
    },
    sitemap: {},
    redirects: [],
    ...over,
  };
}

const finalize = (value = inputs()) =>
  finalizeManifest(dist, value, (w) => warnings.push(w));

async function routes(value = inputs()): Promise<Map<string, SiteRoute>> {
  const manifest = await finalize(value);
  return new Map(manifest.routes.map((r) => [r.path, r]));
}

type Url = Record<string, unknown> & { loc: string };

async function sitemap(): Promise<Url[]> {
  const xml = await readFile(join(dist, 'sitemap.xml'), 'utf8');
  const parsed = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: false,
    isArray: (name) => name === 'url',
  }).parse(xml);
  return parsed.urlset.url ?? [];
}

describe('finalizeManifest', () => {
  it('makes one static route per index.html, without the 404 page', async () => {
    const manifest = await finalize();
    expect(manifest.routes.map((r) => [r.path, r.file, r.kind])).toEqual([
      ['/', 'index.html', 'static'],
      ['/about', 'about/index.html', 'static'],
      ['/blog', 'blog/index.html', 'static'],
      ['/blog/dev/first', 'blog/dev/first/index.html', 'static'],
      ['/blog/dev/second', 'blog/dev/second/index.html', 'static'],
      ['/private', 'private/index.html', 'static'],
    ]);
    expect(manifest.notFound).toBe('404/index.html');
    expect(manifest).toMatchObject({
      version: 2,
      origin: 'https://example.com',
      trailingSlash: 'never',
    });
    expect(Date.parse(manifest.generatedAt)).not.toBeNaN();
    expect(
      JSON.parse(await readFile(join(dist, 'site-manifest.json'), 'utf8')),
    ).toEqual(manifest);
  });

  it('finalize: prerendered instance is static with its own canonical', async () => {
    const route = (await routes()).get('/blog/dev/first');
    expect(route).toMatchObject({
      kind: 'static',
      canonical: '/blog/dev/first',
      index: true,
    });
    expect(route).not.toHaveProperty('head');
  });

  it('warns once about dynamic templates without instances and omits them', async () => {
    await finalize();
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('/u/:id');
    expect(warnings[0]).toContain('/docs/*splat');
    expect(warnings[0]).not.toContain('/blog');
  });

  it('finalize: noindex from meta tag', async () => {
    expect((await routes()).get('/private')?.index).toBe(false);
    expect((await sitemap()).map((u) => u.loc)).not.toContain(
      'https://example.com/private',
    );
  });

  it('drops the self canonical of a noindex page', async () => {
    await writeFile(
      join(dist, 'private/index.html'),
      '<html><head><meta name="robots" content="noindex"><link rel="canonical" href="https://example.com/private"></head></html>',
    );
    expect((await routes()).get('/private')).not.toHaveProperty('canonical');
  });

  it('finalize: hub lastmod is max of children', async () => {
    const map = await routes();
    expect(map.get('/blog')?.lastmod).toBe('2026-05-20T10:00:00Z');
    expect(map.get('/')?.lastmod).toBe('2026-05-20T10:00:00Z');
  });

  it('a hub with its own lastModified keeps it', async () => {
    const map = await routes(inputs({ lastmod: { '/blog': '2025-01-01' } }));
    expect(map.get('/blog')?.lastmod).toBe('2025-01-01');
  });

  it('dates a hub from its indexable pages own dates, not staticLastmod', async () => {
    const map = await routes(
      inputs(
        {
          lastmod: {
            '/blog/dev/first': '2026-03-01',
            '/private': '2026-09-09',
          },
        },
        { staticLastmod: '2026-08-08' },
      ),
    );
    expect(map.get('/')?.lastmod).toBe('2026-03-01');
    expect(map.get('/blog')?.lastmod).toBe('2026-03-01');
    expect(map.get('/blog/dev/second')?.lastmod).toBe('2026-08-08');
  });

  it('a hub whose pages have no date of their own uses staticLastmod', async () => {
    const map = await routes(inputs({ lastmod: {} }));
    expect(map.get('/blog')?.lastmod).toBe('2026-01-10');
  });

  it('names the file and the href of a malformed canonical', async () => {
    await writeFile(
      join(dist, 'about/index.html'),
      '<html><head><link rel="canonical" href="https://["></head></html>',
    );
    await expect(finalize()).rejects.toThrow(
      /about\/index\.html.*"https:\/\/\["/,
    );
  });

  it('lists a static template without a page in the same warning', async () => {
    const value = inputs();
    value.templates.push(template('/ghost'));
    await finalize(value);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('/ghost');
    expect(warnings[0]).toContain('/u/:id');
    expect(warnings[0]).not.toMatch(/\/about|\/404/);
  });

  it('finalize: static page uses staticLastmod', async () => {
    expect((await routes()).get('/about')?.lastmod).toBe('2026-01-10');
  });

  it('has no lastmod without a source', async () => {
    const map = await routes(inputs({}, { staticLastmod: undefined }));
    expect(map.get('/about')).not.toHaveProperty('lastmod');
  });

  it('finalize: md alternate', async () => {
    const map = await routes();
    expect(map.get('/blog/dev/first')?.alternates).toEqual([
      { path: '/blog/dev/first.md', type: 'text/markdown' },
    ]);
    expect(map.get('/about')).not.toHaveProperty('alternates');
  });

  it('applies the trailing slash policy, and reads lastmod in both forms', async () => {
    const always = await routes(
      inputs({ lastmod: {} }, { trailingSlash: 'always' }),
    );
    expect(always.get('/about/')?.file).toBe('about/index.html');
    expect(always.get('/about/')?.canonical).toBe('/about/');
    await rm(join(dist, 'sitemap.xml'));
    const ignore = await routes(
      inputs(
        { lastmod: { '/about/': '2026-02-02' } },
        { trailingSlash: 'ignore' },
      ),
    );
    expect(ignore.get('/about')?.lastmod).toBe('2026-02-02');
  });

  it('finalize: sitemap has only indexable routes and no fragments', async () => {
    await finalize(
      inputs({
        sitemap: {
          '/about': {
            url: '/about',
            changeFrequency: 'monthly',
            priority: 0.5,
            alternates: {
              languages: { it: '/it/about', de: 'https://example.de/about' },
            },
          },
          '/private': { url: '/private' },
          '/missing': { url: '/missing' },
          '/about?x=1': { url: '/about?x=1' },
          'https://other.example/': { url: 'https://other.example/' },
        },
      }),
    );
    const urls = await sitemap();
    expect(urls.map((u) => u.loc)).toEqual([
      'https://example.com/',
      'https://example.com/about',
      'https://example.com/blog',
      'https://example.com/blog/dev/first',
      'https://example.com/blog/dev/second',
    ]);
    expect(urls[1]).toMatchObject({
      lastmod: '2026-01-10',
      changefreq: 'monthly',
      priority: '0.5',
    });
    const xml = await readFile(join(dist, 'sitemap.xml'), 'utf8');
    expect(xml).toContain('hreflang="it" href="https://example.com/it/about"');
    expect(xml).toContain('hreflang="de" href="https://example.de/about"');
    const dropped = warnings.filter((w) => w.includes('sitemap'));
    expect(dropped).toHaveLength(1);
    for (const url of [
      '/private',
      '/missing',
      '/about?x=1',
      'https://other.example/',
    ])
      expect(dropped[0]).toContain(url);
  });

  it('TestFinalizeDetectsForeignSitemap', async () => {
    const foreign = '<urlset/>';
    await writeFile(join(dist, 'sitemap.xml'), foreign);
    await expect(finalize()).rejects.toThrow(/sitemap\.enabled/);
    // Nothing is written, and the other generator's file is left to be seen.
    expect(await readFile(join(dist, 'sitemap.xml'), 'utf8')).toBe(foreign);
    await expect(stat(join(dist, 'site-manifest.json'))).rejects.toThrow();
  });

  it.each([
    [
      'names a missing file',
      JSON.stringify({
        version: 2,
        origin: 'https://old.test',
        trailingSlash: 'always',
        generatedAt: '2026-01-01T00:00:00.000Z',
        routes: [
          {
            path: '/old/',
            kind: 'static',
            file: 'old/index.html',
            status: 200,
          },
        ],
      }),
    ],
    ['is not JSON', '{'],
  ])('replaces an old manifest that %s', async (_, old) => {
    const { generatedAt: _clean, ...clean } = await finalize();
    await rm(join(dist, 'sitemap.xml'));
    await writeFile(join(dist, 'site-manifest.json'), old);
    expect(await finalize()).toMatchObject(clean);
  });

  it('drops a stale sidecar of the sitemap it rewrites', async () => {
    await writeFile(join(dist, 'sitemap.xml.br'), 'stale');
    await finalize();
    await expect(stat(join(dist, 'sitemap.xml.br'))).rejects.toThrow();
  });

  it('finalize: output validates against schema', async () => {
    await finalize(
      inputs(
        { redirects: [{ from: '/old/:id', to: '/about', status: 308 }] },
        { aliasHosts: ['www.example.com'] },
      ),
    );
    validate(
      JSON.parse(await readFile(join(dist, 'site-manifest.json'), 'utf8')),
    );
    expect(validate.errors).toBeNull();
  });

  it.each([
    ['a prerendered instance', '/blog/dev/first', '/blog/dev/first'],
    ['a pattern', '/blog/:category/:post', '/blog/dev/first'],
    ['a splat', '/blog/*rest', '/blog/dev/first'],
  ])('fails when %s redirect shadows a page', async (_, from, path) => {
    await expect(
      finalize(inputs({ redirects: [{ from, to: '/about', status: 301 }] })),
    ).rejects.toThrow(`"${path}"`);
  });

  it('under "ignore" a redirect shadows either slash form, unless it only adds the slash', async () => {
    const redirect = (to: string) =>
      inputs(
        { redirects: [{ from: '/about/', to, status: 301 }] },
        { trailingSlash: 'ignore' },
      );
    await expect(finalize(redirect('/blog'))).rejects.toThrow('"/about"');
    await expect(
      finalize(redirect('https://example.com/about')),
    ).resolves.toBeDefined();
  });

  it('fails when a redirect target is not a route', async () => {
    await expect(
      finalize(
        inputs({ redirects: [{ from: '/old', to: '/nope', status: 301 }] }),
      ),
    ).rejects.toThrow('"/nope"');
  });

  it('fails when the notFound file does not exist', async () => {
    await expect(
      finalize(inputs({}, { notFound: '404.html' })),
    ).rejects.toThrow('404.html');
  });

  const page = (name: string, head: string) =>
    writeFile(
      join(dist, name, 'index.html'),
      `<html><head>${head}</head><body></body></html>`,
    );

  it('lists only self-canonical indexable pages', async () => {
    await page(
      'blog/dev/first',
      '<link rel="canonical" href="https://example.com/about">',
    );
    await page(
      'blog/dev/second',
      '<link rel="canonical" href="https://other.example/second">',
    );
    await page(
      'private',
      '<meta http-equiv="refresh" content="0; url=/about"><meta name="robots" content="noindex">',
    );
    await page('blog', '<meta http-equiv="refresh" content="0; url=/about">');
    await finalize();
    expect((await sitemap()).map((u) => u.loc)).toEqual([
      'https://example.com/',
      'https://example.com/about',
    ]);
  });

  it('dates a page from its own dateModified before staticLastmod', async () => {
    const article = { '@type': 'Article', dateModified: '2026-06-06' };
    const script = `<script type="application/ld+json">${JSON.stringify(article)}</script>`;
    await page('about', script);
    await page('blog/dev/first', script);
    const map = await routes();
    expect(map.get('/about')?.lastmod).toBe('2026-06-06');
    // `sitemap.ts` still comes first.
    expect(map.get('/blog/dev/first')?.lastmod).toBe('2026-03-01');
  });

  it('reads canonicals and redirects under a base', async () => {
    const at = (path: string) => `https://example.com/repo${path}`;
    await writeFile(
      join(dist, 'about/index.html'),
      `<html><head><link rel="canonical" href="${at('/about')}"></head></html>`,
    );
    await writeFile(
      join(dist, 'private/index.html'),
      '<html><head><link rel="canonical" href="https://example.com/private"></head></html>',
    );
    const map = await routes(inputs({ base: '/repo' }));
    expect(map.get('/about')?.canonical).toBe('/about');
    // The site at the root of the host is another one.
    expect(map.get('/private')).not.toHaveProperty('canonical');
    const locs = (await sitemap()).map((u) => u.loc);
    expect(locs).toContain(at('/about'));
    expect(locs).not.toContain(at('/private'));
  });

  it('takes hreflang alternates from the page', async () => {
    const alternates =
      '<link rel="alternate" hreflang="en" href="/about"><link rel="alternate" hreflang="it" href="https://example.com/it/about">';
    await page('about', alternates);
    await page('blog', alternates);
    await finalize(
      inputs({
        sitemap: {
          '/blog': {
            url: '/blog',
            alternates: { languages: { de: '/de/blog' } },
          },
        },
      }),
    );
    const links = (await sitemap()).map((u) => [
      u.loc,
      [u['xhtml:link'] ?? []].flat().map((l) => {
        const link = l as Record<string, string>;
        return [link['@_hreflang'], link['@_href']];
      }),
    ]);
    expect(links).toContainEqual([
      'https://example.com/about',
      [
        ['en', 'https://example.com/about'],
        ['it', 'https://example.com/it/about'],
      ],
    ]);
    expect(links).toContainEqual([
      'https://example.com/blog',
      [['de', 'https://example.com/de/blog']],
    ]);
  });
});

it('replaceFile refuses a file outside the build', async () => {
  const site = await loadSite(dist, { origin: 'https://example.com' });
  await expect(replaceFile(site, '../escaped.md', 'x')).rejects.toThrow(
    'vite-seo: "../escaped.md" is outside the build',
  );
});
