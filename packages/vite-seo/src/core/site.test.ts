import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { siteFixture } from '../check/test-helpers';
import { normalizePath } from '../manifest/path';
import {
  type Site,
  isSitePath,
  loadSite,
  ownPath,
  pageUrl,
  redirectSource,
} from './site';

const ORIGIN = 'https://example.com';
const dirs: string[] = [];

afterEach(async () => {
  await Promise.all(
    dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  );
});

async function fixture(files: Record<string, string>): Promise<string> {
  const dist = await mkdtemp(join(tmpdir(), 'vite-seo-site-'));
  dirs.push(dist);
  for (const [name, body] of Object.entries(files)) {
    await mkdir(dirname(join(dist, name)), { recursive: true });
    await writeFile(join(dist, name), body);
  }
  return dist;
}

const html = (title: string) =>
  `<!doctype html><html><head><title>${title}</title></head><body><main>${title}</main></body></html>`;

const sitemap = (...locs: string[]) =>
  `<?xml version="1.0"?><urlset>${locs.map((l) => `<url><loc>${l}</loc></url>`).join('')}</urlset>`;

const manifest = (extra: object) =>
  JSON.stringify({
    version: 2,
    origin: ORIGIN,
    generatedAt: '2026-01-01T00:00:00Z',
    routes: [],
    ...extra,
  });

const paths = (site: Site) => site.pages.map((p) => p.path);

describe('loadSite', () => {
  it('loadSite gives mainMarkdown only with markdown: true', async () => {
    const dist = await fixture({ 'index.html': html('Home') });
    const plain = await loadSite(dist, { origin: ORIGIN });
    expect(plain.byPath.get('/')?.mainMarkdown).toBeUndefined();
    const site = await loadSite(dist, { origin: ORIGIN, markdown: true });
    expect(site.byPath.get('/')?.mainMarkdown).toBe('Home');
  });

  it('takes HTML with no document tag for no page', async () => {
    const dist = await fixture({
      'index.html': html('Home'),
      'google123.html': 'google-site-verification: google123.html',
      'part.html': '<header>Only a fragment</header>',
    });
    const site = await loadSite(dist, { origin: ORIGIN });
    expect(paths(site)).toEqual(['/']);
    expect(isSitePath(site, '/google123.html')).toBe(true);
  });

  it('takes minified HTML with any document tag for a page', async () => {
    const dist = await fixture({
      'index.html': html('Home'),
      'mini.html': '<title>Mini</title>Some body text',
      'meta.html': '<META charset="utf-8"><p>Text</p>',
      'google0123abcd.html': 'google-site-verification: google0123abcd.html',
    });
    const site = await loadSite(dist, { origin: ORIGIN });
    expect(paths(site)).toEqual(['/', '/meta', '/mini']);
  });

  it('loadSite maps html files to paths without a manifest', async () => {
    const dist = await fixture({
      'index.html': html('Home'),
      'a/index.html': html('A'),
      'b.html': html('B'),
      '404.html': html('Missing'),
      'assets/x.js': '',
      '.vite-seo/y.html': html('Hidden'),
      'robots.txt': 'User-agent: *\nDisallow: /b\n',
    });
    const site = await loadSite(dist, { origin: `${ORIGIN}/` });

    expect(paths(site)).toEqual(['/', '/404', '/a', '/b']);
    expect(site.origin).toBe(ORIGIN);
    expect(site.dist).toBe(dist);
    expect(site.aliasHosts).toEqual([]);
    expect(site.trailingSlash).toBe('never');
    expect(site.redirects).toEqual([]);
    expect(site.dynamic).toEqual([]);
    expect(site.fromManifest).toBe(false);
    expect(site.byPath.get('/a')).toMatchObject({
      file: 'a/index.html',
      title: 'A',
      notFound: false,
      inSitemap: false,
    });
    expect(site.byPath.get('/404')?.notFound).toBe(true);
    expect([...site.files]).toEqual([
      '404.html',
      'a/index.html',
      'assets/x.js',
      'b.html',
      'index.html',
      'robots.txt',
    ]);
    expect(site.robots?.groups).toEqual([
      { agents: ['*'], allow: [], disallow: ['/b'] },
    ]);
  });

  it('loadSite takes build options without a manifest', async () => {
    const files = {
      'index.html': html('Home'),
      'a/index.html': html('A'),
      '404.html': html('Not this one'),
      'missing.html': html('Missing'),
      'sitemap.xml': sitemap(`${ORIGIN}/a/`),
    };
    const opts: Parameters<typeof loadSite>[1] = {
      origin: ORIGIN,
      trailingSlash: 'always',
      aliasHosts: ['www.example.com'],
      redirects: [{ from: '/old', to: '/a/', status: 308 }],
      notFound: './missing.html',
    };
    const site = await loadSite(await fixture(files), opts);
    expect(site.pages.map((p) => [p.path, p.notFound, p.inSitemap])).toEqual([
      ['/', false, false],
      ['/404/', false, false],
      ['/a/', false, true],
      ['/missing/', true, false],
    ]);
    expect(site).toMatchObject({
      trailingSlash: 'always',
      aliasHosts: ['www.example.com'],
      redirects: [{ from: '/old', to: '/a/' }],
      fromManifest: false,
    });
    await expect(
      loadSite(await fixture({}), { origin: ORIGIN, notFound: 'x.html' }),
    ).rejects.toThrow('"x.html" is not in the build');

    // A manifest has the last word.
    const built = await loadSite(
      await fixture({ ...files, 'site-manifest.json': manifest({}) }),
      opts,
    );
    expect(built).toMatchObject({
      trailingSlash: 'never',
      aliasHosts: [],
      redirects: [],
      pages: [],
    });
  });

  it('takes 404/index.html as the not-found page', async () => {
    const dist = await fixture({ '404/index.html': html('Missing') });
    const site = await loadSite(dist, { origin: ORIGIN });
    expect(site.pages).toMatchObject([{ path: '/404', notFound: true }]);
    expect(site.robots).toBeUndefined();
  });

  it('keeps one page per path, preferring a/index.html to a.html', async () => {
    const dist = await fixture({
      'a.html': html('Flat'),
      'a/index.html': html('Dir'),
    });
    const site = await loadSite(dist, { origin: ORIGIN });
    expect(site.pages).toMatchObject([{ path: '/a', file: 'a/index.html' }]);
  });

  it('loadSite uses site-manifest.json routes, redirects and notFound', async () => {
    const dist = await fixture({
      'site-manifest.json': manifest({
        trailingSlash: 'always',
        aliasHosts: ['www.example.com'],
        notFound: '404.html',
        redirects: [{ from: '/old', to: '/a/', status: 308 }],
        routes: [
          { path: '/', file: 'index.html', kind: 'static', index: true },
          { path: '/a/', file: 'a/index.html', kind: 'static', index: false },
          { path: '/p/:id', file: 'shell.html', kind: 'dynamic', index: true },
        ],
      }),
      'index.html': html('Home'),
      'a/index.html': html('A'),
      'shell.html': html('Shell'),
      '404.html': html('Missing'),
      'other.html': html('Other'),
    });
    const site = await loadSite(dist, { origin: 'https://ignored.test' });

    expect(site.fromManifest).toBe(true);
    expect(site.origin).toBe(ORIGIN);
    expect(site.aliasHosts).toEqual(['www.example.com']);
    expect(site.trailingSlash).toBe('always');
    expect(site.redirects).toEqual([{ from: '/old', to: '/a/' }]);
    expect(site.dynamic).toEqual(['/p/:id']);
    expect(paths(site)).toEqual(['/', '/404/', '/a/']);
    expect(site.pages.map((p) => p.notFound)).toEqual([false, true, false]);
    expect(site.byPath.get('/a/')?.title).toBe('A');
  });

  it('takes the markdown alternate of a manifest route', async () => {
    const dist = await fixture({
      'site-manifest.json': manifest({
        routes: [
          {
            path: '/a',
            file: 'a/index.html',
            kind: 'static',
            index: true,
            alternates: [{ path: '/a.md', type: 'text/markdown' }],
          },
        ],
      }),
      'a/index.html': html('A'),
      'a.md': '# A',
    });
    const site = await loadSite(dist);
    expect(site.byPath.get('/a')?.markdown).toBe('/a.md');
  });

  it('names a manifest file that is not in the build', async () => {
    const dist = await fixture({
      'site-manifest.json': manifest({
        routes: [
          { path: '/', file: '../index.html', kind: 'static', index: true },
        ],
      }),
    });
    await expect(loadSite(dist)).rejects.toThrow(
      'vite-seo: site-manifest.json names "../index.html", which is not in the build',
    );
  });

  it.each(['/a', '/a/'])(
    'answers both slash forms under "ignore" for the route %s',
    async (path) => {
      const dist = await fixture({
        'site-manifest.json': manifest({
          trailingSlash: 'ignore',
          notFound: '404/index.html',
          routes: [{ path, file: 'a/index.html', kind: 'static', index: true }],
        }),
        'a/index.html': html('A'),
        '404/index.html': html('Missing'),
        'sitemap.xml': sitemap(`${ORIGIN}/a/`),
      });
      const site = await loadSite(dist);
      expect(site.trailingSlash).toBe('ignore');
      expect(paths(site)).toEqual(['/404', '/a']);
      for (const href of ['/a', '/a/']) {
        const page = site.byPath.get(ownPath(site, href, '/') as string);
        expect(page).toMatchObject({ title: 'A', inSitemap: true });
      }
    },
  );

  it.each(['{"origin":"https://example.com"}', '{"routes":{}}', 'null'])(
    'rejects %s, which is not a manifest',
    async (body) => {
      const dist = await fixture({ 'site-manifest.json': body });
      await expect(loadSite(dist)).rejects.toThrow(
        new Error(
          `vite-seo: ${dist}/site-manifest.json is not a site manifest (no routes)`,
        ),
      );
    },
  );

  it('loadSite requires --origin without a manifest', async () => {
    const dist = await fixture({ 'index.html': html('Home') });
    await expect(loadSite(dist)).rejects.toThrow(
      new Error(`vite-seo: no site-manifest.json in ${dist}; pass --origin`),
    );
  });

  it('rejects an origin that is not an http URL', async () => {
    const dist = await fixture({ 'index.html': html('Home') });
    await expect(loadSite(dist, { origin: 'example.com' })).rejects.toThrow(
      'vite-seo: invalid origin "example.com"',
    );
  });

  it('loadSite decodes percent-encoded paths', async () => {
    const dist = await fixture({
      'blog/café/index.html': html('Café'),
      'sitemap.xml': sitemap(`${ORIGIN}/blog/caf%C3%A9`),
    });
    const site = await loadSite(dist, { origin: ORIGIN });
    const page = site.byPath.get(
      normalizePath(decodeURIComponent('/blog/caf%C3%A9')),
    );
    expect(page).toMatchObject({ title: 'Café', inSitemap: true });
    expect(ownPath(site, '/blog/caf%C3%A9', '/')).toBe('/blog/café');
  });

  it('sets inSitemap from the absolute URLs in sitemap.xml', async () => {
    const dist = await fixture({
      'index.html': html('Home'),
      'a&b/index.html': html('Amp'),
      'c/index.html': html('C'),
      'd/index.html': html('D'),
      'sitemap.xml': sitemap(
        ` ${ORIGIN} `,
        `${ORIGIN}/a&amp;b/`,
        'https://other.com/c',
        '/d',
      ),
    });
    const site = await loadSite(dist, { origin: ORIGIN });
    expect(site.pages.map((p) => [p.path, p.inSitemap])).toEqual([
      ['/', true],
      ['/a&b', true],
      ['/c', false],
      ['/d', false],
    ]);
  });

  it('matches sitemap URLs of the .html files of pages', async () => {
    const dist = await fixture({
      'index.html': html('Home'),
      'guide/intro.html': html('Intro'),
      'sitemap.xml': sitemap(
        `${ORIGIN}/index.html`,
        `${ORIGIN}/guide/intro.html`,
      ),
    });
    const site = await loadSite(dist, { origin: ORIGIN });
    expect(site.pages.map((p) => [p.path, p.inSitemap])).toEqual([
      ['/', true],
      ['/guide/intro', true],
    ]);
  });

  it('reads sitemap-index.xml and the Sitemap lines of robots.txt', async () => {
    const dist = await fixture({
      'a/index.html': html('A'),
      'b/index.html': html('B'),
      'sitemap-index.xml': `<sitemapindex><sitemap><loc>${ORIGIN}/sitemap-0.xml</loc></sitemap></sitemapindex>`,
      'sitemap-0.xml': sitemap(`${ORIGIN}/a/`),
      'robots.txt': `User-agent: *\nAllow: /\nSitemap: ${ORIGIN}/extra.xml\n`,
      'extra.xml': sitemap(`${ORIGIN}/b`),
    });
    const site = await loadSite(dist, { origin: ORIGIN });
    expect(site.pages.map((p) => [p.path, p.inSitemap])).toEqual([
      ['/a', true],
      ['/b', true],
    ]);
  });

  it('follows a sitemap index one level into the files of the build', async () => {
    const index = (...locs: string[]) =>
      `<sitemapindex>${locs.map((l) => `<sitemap><loc>${l}</loc></sitemap>`).join('')}</sitemapindex>`;
    const dist = await fixture({
      'a/index.html': html('A'),
      'b/index.html': html('B'),
      'c/index.html': html('C'),
      'd/index.html': html('D'),
      'sitemap.xml': index(
        `${ORIGIN}/sitemaps/one.xml`,
        `${ORIGIN}/nested.xml`,
        `${ORIGIN}/missing.xml`,
        'https://other.com/foreign.xml',
      ),
      'sitemaps/one.xml': sitemap(`${ORIGIN}/a`, `${ORIGIN}/b`),
      'nested.xml': index(`${ORIGIN}/deep.xml`),
      'deep.xml': sitemap(`${ORIGIN}/c`),
      'foreign.xml': sitemap(`${ORIGIN}/d`),
    });
    const site = await loadSite(dist, { origin: ORIGIN });
    expect(site.pages.map((p) => [p.path, p.inSitemap])).toEqual([
      ['/a', true],
      ['/b', true],
      ['/c', false],
      ['/d', false],
    ]);
  });
});

describe('ownPath under "always"', () => {
  const site = {
    origin: ORIGIN,
    base: '',
    aliasHosts: [] as string[],
    trailingSlash: 'always',
  } as Site;

  it.each([
    ['/a', '/a/'],
    ['/a/', '/a/'],
    ['/', '/'],
    ['/feed.xml', '/feed.xml'],
    ['b', '/a/b/'],
  ])('%s from /a/ is %s', (href, expected) => {
    expect(ownPath(site, href, '/a/')).toBe(expected);
  });
});

describe('redirectSource', () => {
  const site = (trailingSlash: Site['trailingSlash']) =>
    ({
      trailingSlash,
      redirects: ['/old', '/slash/', '/blog/:slug', '/docs/*rest'].map(
        (from) => ({ from, to: '/' }),
      ),
    }) as Site;

  it.each([
    ['/old', true],
    ['/old/', true],
    ['/slash', true],
    ['/blog/x', true],
    ['/docs/a/b', true],
    ['/blog', false],
    ['/blog/x/y', false],
    ['/docs', false],
    ['/new', false],
  ])('%s is %s under every policy', (path, expected) => {
    for (const policy of ['never', 'always', 'ignore'] as const)
      expect([policy, redirectSource(site(policy), path)]).toEqual([
        policy,
        expected,
      ]);
  });
});

describe('isSitePath', () => {
  const site = {
    byPath: new Map([['/a', {}]]),
    files: new Set([
      'index.html',
      'feed.xml',
      'docs/index.html',
      'legacy.html',
      'blog/café.md',
    ]),
    dynamic: ['/p/:id', '/files/*rest', '/q/:id/'],
  } as unknown as Site;

  it.each([
    ['/a', true],
    ['/', true],
    ['/feed.xml', true],
    ['/docs', true],
    ['/docs/', true],
    ['/legacy', true],
    ['/blog/caf%C3%A9.md', true],
    ['/p/1', true],
    ['/p/1/', true],
    ['/q/1', true],
    ['/files/x/y', true],
    ['/p', false],
    ['/p/1/2', false],
    ['/files', false],
    ['/nope', false],
  ])('%s is %s', (path, expected) => {
    expect(isSitePath(site, path)).toBe(expected);
  });
});

describe('ownPath', () => {
  const site = {
    origin: ORIGIN,
    base: '',
    aliasHosts: ['www.example.com'],
    trailingSlash: 'never',
  } as Site;

  it.each([
    ['https://www.example.com/x', '/', '/x'],
    ['https://example.com/x/?q=1#h', '/', '/x'],
    ['https://other.com/x', '/', undefined],
    ['mailto:a@b', '/', undefined],
    ['tel:+39000', '/', undefined],
    ['javascript:void(0)', '/', undefined],
    ['//example.com/x', '/', '/x'],
    ['//other.com/x', '/', undefined],
    ['../y', '/a/b', '/y'],
    ['c', '/a/b', '/a/c'],
    ['?q=1', '/a/b', '/a/b'],
    ['#top', '/a', undefined],
    ['', '/a', undefined],
    ['http://[', '/', undefined],
    ['%E0%A4%A', '/', '/%E0%A4%A'],
  ])('%s against %s', (href, base, expected) => {
    expect(ownPath(site, href, base)).toBe(expected);
  });
});

describe('pageUrl', () => {
  it('pageUrl encodes like a sitemap loc', () => {
    const site = siteFixture({});
    expect(pageUrl(site, '/blog/café/')).toBe(`${ORIGIN}/blog/caf%C3%A9/`);
    expect(pageUrl(site, '/a?b#c')).toBe(`${ORIGIN}/a%3Fb%23c`);
    expect(pageUrl(siteFixture({}, { base: '/docs' }), '/x')).toBe(
      `${ORIGIN}/docs/x`,
    );
  });
});
