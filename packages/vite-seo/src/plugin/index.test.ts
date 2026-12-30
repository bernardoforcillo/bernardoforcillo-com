import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { XMLValidator } from 'fast-xml-parser';
import {
  build,
  createBuilder,
  createLogger,
  createServer,
  resolveConfig,
} from 'vite';
import type { Plugin, Rollup } from 'vite';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { run as finalize } from '../bin/cli';
import { HASHES_FILE } from '../generate/hashes';
import { DEFAULT_ROBOTS, robotsTxt } from '../generate/robots';
import { tanstack } from '../tanstack';
import { prerenderRoutes } from '../tanstack/prerender';
import type { ContentEntry } from '../types';
import { viteSeo } from './index';
import { DEPRECATED } from './legacy';

vi.mock('../tanstack/prerender', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../tanstack/prerender')>();
  return { ...actual, prerenderRoutes: vi.fn(actual.prerenderRoutes) };
});

function captureLogger(messages: string[]) {
  const logger = createLogger('info');
  logger.warn = (m) => void messages.push(m);
  logger.warnOnce = (m) => void messages.push(m);
  logger.info = () => undefined;
  logger.error = () => undefined;
  return logger;
}

const dirs: string[] = [];

function fixture(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'vite-seo-'));
  dirs.push(root);
  mkdirSync(join(root, 'src'), { recursive: true });
  writeFileSync(
    join(root, 'index.html'),
    '<!doctype html><html><head><title>t</title></head><body></body></html>',
  );
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(root, 'src', name), content);
  }
  return root;
}

async function run(root: string, options?: Parameters<typeof viteSeo>[0]) {
  const result = (await build({
    root,
    configFile: false,
    logLevel: 'silent',
    plugins: [viteSeo(options)],
    build: { write: false, outDir: join(root, 'dist') },
  })) as Rollup.RollupOutput | Rollup.RollupOutput[];
  const out = Array.isArray(result) ? result[0] : result;
  const get = (name: string) => {
    const f = out.output.find((o) => o.fileName === name);
    if (!f) return undefined;
    return f.type === 'asset' ? String(f.source) : f.code;
  };
  return { get, names: out.output.map((o) => o.fileName) };
}

const sitemapTs = `export default async () => [{ url: "https://example.com/a" }];`;
const robotsTs = `export default { rules: { userAgent: "*", allow: "/" } };`;
const manifestTs = `export default { name: "App", short_name: "A" };`;

afterEach(() => {
  for (const d of dirs.splice(0))
    rmSync(d, { recursive: true, force: true, maxRetries: 5 });
});

describe('viteSeo build', () => {
  it('emits sitemap.xml and robots.txt', async () => {
    const root = fixture({ 'sitemap.ts': sitemapTs, 'robots.ts': robotsTs });
    const { get } = await run(root);
    expect(get('sitemap.xml')).toContain('<loc>https://example.com/a</loc>');
    expect(get('robots.txt')).toContain('User-Agent: *');
  }, 60000);

  it('emits manifest and injects the link tag', async () => {
    const root = fixture({ 'manifest.ts': manifestTs });
    const { get } = await run(root);
    expect(JSON.parse(get('manifest.webmanifest')!).name).toBe('App');
    expect(get('index.html')).toContain(
      '<link rel="manifest" href="/manifest.webmanifest">',
    );
  }, 60000);

  it('appends Sitemap line to robots.txt using siteUrl', async () => {
    const root = fixture({ 'sitemap.ts': sitemapTs, 'robots.ts': robotsTs });
    const { get } = await run(root, { siteUrl: 'https://example.com' });
    expect(get('robots.txt')).toContain(
      'Sitemap: https://example.com/sitemap.xml',
    );
  }, 60000);

  it('ignores missing convention files', async () => {
    const root = fixture({});
    const { get, names } = await run(root);
    expect(get('index.html')).not.toContain('rel="manifest"');
    expect(names).not.toContain('sitemap.xml');
    expect(names).not.toContain('robots.txt');
    expect(names).not.toContain('manifest.webmanifest');
  }, 60000);
});

describe('viteSeo dev', () => {
  it('serves sitemap.xml and robots.txt', async () => {
    const root = fixture({ 'sitemap.ts': sitemapTs, 'robots.ts': robotsTs });
    const server = await createServer({
      root,
      configFile: false,
      logLevel: 'silent',
      appType: 'custom',
      server: { middlewareMode: true },
      plugins: [viteSeo()],
    });
    try {
      const call = (url: string) =>
        new Promise<{ status: number; type: string; body: string }>(
          (resolve, reject) => {
            const chunks: string[] = [];
            const headers: Record<string, string> = {};
            const res = {
              statusCode: 200,
              setHeader: (k: string, v: string) =>
                void (headers[k.toLowerCase()] = v),
              getHeader: (k: string) => headers[k.toLowerCase()],
              write: (c: string) => void chunks.push(String(c)),
              end: (c?: string) => {
                if (c) chunks.push(String(c));
                resolve({
                  status: res.statusCode,
                  type: headers['content-type'] ?? '',
                  body: chunks.join(''),
                });
              },
            };
            server.middlewares(
              { url, method: 'GET', headers: {} } as never,
              res as never,
              (err?: unknown) => reject(err ?? new Error('not handled ' + url)),
            );
          },
        );
      const s = await call('/sitemap.xml');
      expect(s.status).toBe(200);
      expect(s.type).toContain('application/xml');
      expect(s.body).toContain('https://example.com/a');
      const r = await call('/robots.txt');
      expect(r.status).toBe(200);
      expect(r.type).toContain('text/plain');
    } finally {
      await server.close();
    }
  }, 60000);
});

const fixturesDir = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../test-fixtures/plugin',
);

async function runFixture(
  name: string,
  options?: Parameters<typeof viteSeo>[0],
) {
  return run(join(fixturesDir, name), options);
}

const INPUTS = '.vite-seo/manifest-inputs.json';
const withSite = { siteUrl: 'https://example.com' };

describe('viteSeo manifest inputs', () => {
  const inputs = (get: (name: string) => string | undefined) =>
    JSON.parse(get(INPUTS)!) as {
      origin: string;
      templates: { path: string; dynamic: boolean }[];
      redirects: unknown[];
      lastmod: Record<string, string>;
    };
  const paths = (get: (name: string) => string | undefined) =>
    inputs(get)
      .templates.map((r) => r.path)
      .sort();

  it('plugin: no seo-routes.json emitted', async () => {
    for (const options of [{}, withSite, { manifest: false as const }]) {
      const { names } = await runFixture('default', options);
      expect(names).not.toContain('seo-routes.json');
    }
  }, 60000);

  it('writes the inputs from the default src/routeTree.gen.ts', async () => {
    const { get } = await runFixture('default', withSite);
    expect(inputs(get).origin).toBe('https://example.com');
    expect(paths(get)).toEqual(['/', '/about', '/posts/$postId']);
  }, 60000);

  it('honours the routeTree option (relative and absolute path)', async () => {
    const abs = join(fixturesDir, 'custom', 'src', 'tree.ts');
    for (const routeTree of ['src/tree.ts', abs]) {
      const { get } = await runFixture('custom', { ...withSite, routeTree });
      expect(paths(get)).toHaveLength(3);
    }
  }, 60000);

  it('takes lastmod from sitemap.ts and does not emit sitemap.xml', async () => {
    const root = site({
      'src/sitemap.js': `export default [{ url: "https://example.com/a", lastModified: "2026-01-02" }];`,
      'src/robots.js': `export default { rules: { userAgent: "*" } };`,
    });
    const { get, names } = await run(root, {
      ...withSite,
      manifest: { redirects: () => [{ from: '/old', to: '/a' }] },
    });
    expect(inputs(get).lastmod).toEqual({ '/a': '2026-01-02' });
    expect(inputs(get).redirects).toEqual([
      { from: '/old', to: '/a', status: 301 },
    ]);
    expect(names).not.toContain('sitemap.xml');
    expect(get('robots.txt')).toContain('/sitemap.xml');
  }, 60000);

  it('manifest: false keeps sitemap.xml and writes no inputs', async () => {
    const root = site({ 'src/sitemap.js': sitemapTs });
    const { names } = await run(root, { ...withSite, manifest: false });
    expect(names).toContain('sitemap.xml');
    expect(names).not.toContain(INPUTS);
  }, 60000);

  it('without siteUrl warns once and leaves the other outputs', async () => {
    const root = site({ 'src/sitemap.js': sitemapTs });
    const warns: string[] = [];
    const result = (await build({
      root,
      configFile: false,
      customLogger: captureLogger(warns),
      plugins: [viteSeo()],
      build: { write: false, outDir: join(root, 'dist') },
    })) as Rollup.RollupOutput;
    const names = result.output.map((o) => o.fileName);
    expect(warns.filter((w) => /manifest.*siteUrl/i.test(w))).toHaveLength(1);
    expect(names).toContain('sitemap.xml');
    expect(names).not.toContain(INPUTS);
  }, 60000);

  it('writes the inputs into the client outDir only', async () => {
    const root = site({
      'src/sitemap.js': sitemapTs,
      'src/server.js': 'export default 1;',
    });
    const warns: string[] = [];
    const builder = await createBuilder({
      root,
      configFile: false,
      customLogger: captureLogger(warns),
      // Left to finalize, or `closeBundle` would remove the inputs.
      plugins: [viteSeo({ ...withSite, pipeline: 'cli' })],
      environments: {
        client: { build: { outDir: join(root, 'dist/client') } },
        ssr: {
          build: {
            outDir: join(root, 'dist/server'),
            rollupOptions: { input: join(root, 'src/server.js') },
          },
        },
      },
    });
    await builder.build(builder.environments.client!);
    await builder.build(builder.environments.ssr!);
    expect(existsSync(join(root, 'dist/client', INPUTS))).toBe(true);
    expect(existsSync(join(root, 'dist/server', INPUTS))).toBe(false);
    expect(existsSync(join(root, 'dist/server/sitemap.xml'))).toBe(false);
  }, 60000);

  it('emits nothing without a route tree file, conventions or content', async () => {
    const { names } = await runFixture('none', withSite);
    expect(names).not.toContain(INPUTS);
  }, 60000);

  it('fails naming the file when routeTree is not exported', async () => {
    await expect(runFixture('broken')).rejects.toThrow(/routeTree\.gen\.ts/);
  }, 60000);

  it('fails naming the file when the module cannot be loaded', async () => {
    await expect(
      runFixture('missing', { routeTree: 'src/nope.ts' }),
    ).rejects.toThrow(/nope\.ts/);
  }, 60000);
});

// ---------------------------------------------------------------------------
// Feed, llms.txt and markdown
// ---------------------------------------------------------------------------

const contentSite = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../test-fixtures/content-site',
);

/** Temporary site with arbitrary files (paths relative to the root) and no route tree. */
function site(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'vite-seo-site-'));
  dirs.push(root);
  writeFileSync(
    join(root, 'index.html'),
    '<!doctype html><html><head><title>t</title></head><body></body></html>',
  );
  for (const [name, text] of Object.entries(files)) {
    const p = join(root, name);
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, text);
  }
  return root;
}

const feedTs = (extra = '') =>
  `export default (ctx) => ({ title: "Blog & Co", link: ctx.siteUrl ?? "/", ${extra} items: ctx.content.map((e) => ({ title: e.title, url: e.url, date: e.date })) });`;
const post = '---\ntitle: Post\ndate: 2026-01-01\n---\nBody';

describe('viteSeo content-site build', () => {
  const options = {
    siteUrl: 'https://example.com',
    content: { dir: 'content' },
  };

  it('emits feed, llms, markdown files and the feed link', async () => {
    const { get, names } = await run(contentSite, options);
    const feed = get('feed.xml')!;
    expect(XMLValidator.validate(feed)).toBe(true);
    expect(feed).toContain('https://example.com/blog/ciao');
    expect(feed).toContain('Hello: world &amp; co');
    expect(feed).not.toContain('Draft');
    expect(get('llms.txt')).toContain('https://example.com/blog/ciao');
    expect(names).not.toContain('sitemap.xml');
    expect(JSON.parse(get(INPUTS)!).lastmod).toEqual({});
    expect(names).not.toContain('atom.xml');
    expect(names).not.toContain('bozza.md');
    expect(get('blog/ciao.md')).toContain('Post body with ]]> and & inside.');
    expect(get('blog/ciao.md')).toMatch(/^---\ntitle: /);
    expect(get('index.md')).toContain('Welcome to the site.');
    expect(get('index.html')).toContain(
      '<link rel="alternate" type="application/rss+xml" title="My site &amp; blog" href="/feed.xml">',
    );
  }, 60000);

  it('prerenders uncovered static routes: about.md after content in llms-full.txt, content wins on /', async () => {
    const { get, names } = await run(contentSite, options);
    expect(get('about.md')).toContain('ABOUT-ROUTE-TEXT');
    expect(get('about.md')).toContain('title: About us');
    expect(get('index.md')).not.toContain('HOME-ROUTE');
    const full = get('llms-full.txt')!;
    expect(full).not.toContain('HOME-ROUTE');
    expect(full.indexOf('Post body')).toBeGreaterThan(-1);
    expect(full.indexOf('ABOUT-ROUTE-TEXT')).toBeGreaterThan(
      full.indexOf('Post body'),
    );
    expect(full.indexOf('Welcome to the site.')).toBeLessThan(
      full.indexOf('ABOUT-ROUTE-TEXT'),
    );
    expect(names).toContain(INPUTS);
  }, 60000);

  it('markdown.prerender false disables the pages', async () => {
    const { get, names } = await run(contentSite, {
      ...options,
      markdown: { prerender: false },
    });
    expect(names).not.toContain('about.md');
    expect(get('llms-full.txt')).not.toContain('ABOUT-ROUTE-TEXT');
  }, 60000);

  it('without content the prerendered pages are still emitted, including / and llms-full.txt', async () => {
    const { get } = await run(contentSite, { siteUrl: 'https://example.com' });
    expect(get('index.md')).toContain('HOME-ROUTE');
    expect(get('about.md')).toContain('ABOUT-ROUTE-TEXT');
    expect(get('llms-full.txt')).toContain('HOME-ROUTE');
  }, 60000);
});

describe('viteSeo feed formats and links', () => {
  it('formats rss/atom/json emit three files and three links', async () => {
    const root = site({
      'src/feed.js': feedTs('formats: ["rss", "atom", "json"],'),
      'content/a.md': post,
    });
    const { get } = await run(root, { content: { dir: 'content' } });
    expect(XMLValidator.validate(get('feed.xml')!)).toBe(true);
    expect(XMLValidator.validate(get('atom.xml')!)).toBe(true);
    expect(JSON.parse(get('feed.json')!).title).toBe('Blog & Co');
    const html = get('index.html')!;
    expect(html).toContain(
      '<link rel="alternate" type="application/rss+xml" title="Blog &amp; Co" href="/feed.xml">',
    );
    expect(html).toContain(
      '<link rel="alternate" type="application/atom+xml" title="Blog &amp; Co" href="/atom.xml">',
    );
    expect(html).toContain(
      '<link rel="alternate" type="application/feed+json" title="Blog &amp; Co" href="/feed.json">',
    );
    expect(html.match(/rel="alternate"/g)).toHaveLength(3);
  }, 60000);

  it('duplicate formats emit once', async () => {
    const root = site({
      'src/feed.js': feedTs('formats: ["rss", "rss"],'),
      'content/a.md': post,
    });
    const { get } = await run(root, { content: { dir: 'content' } });
    expect(get('index.html')!.match(/rel="alternate"/g)).toHaveLength(1);
  }, 60000);

  it('no feed file: no feed output and no link', async () => {
    const root = site({ 'content/a.md': post });
    const { get, names } = await run(root, { content: { dir: 'content' } });
    expect(names.filter((n) => /^(feed|atom)\./.test(n))).toEqual([]);
    expect(names).not.toContain('llms.txt');
    expect(names).not.toContain('llms-full.txt');
    expect(get('a.md')).toContain('Body');
    expect(get('index.html')).not.toContain('rel="alternate"');
  }, 60000);

  it('no content option: no .md and no llms-full.txt', async () => {
    const root = site({
      'src/llms.js': `export default (ctx) => ({ title: "S", sections: [] });`,
    });
    const { get, names } = await run(root);
    expect(get('llms.txt')).toContain('# S');
    expect(names.filter((n) => n.endsWith('.md'))).toEqual([]);
    expect(names).not.toContain('llms-full.txt');
  }, 60000);

  it('a plain exported value still works and ctx reaches robots/manifest functions', async () => {
    const root = site({
      'src/sitemap.js': `export default [{ url: "https://example.com/plain" }];`,
      'src/robots.js': `export default (ctx) => ({ rules: { userAgent: "*", disallow: "/" + ctx.content.length + ctx.pages.length } });`,
      'src/manifest.js': `export default (ctx) => ({ name: "n" + ctx.content.length });`,
      'content/a.md': post,
    });
    const { get } = await run(root, { content: { dir: 'content' } });
    expect(get('sitemap.xml')).toContain('/plain');
    expect(get('robots.txt')).toContain('Disallow: /10');
    expect(JSON.parse(get('manifest.webmanifest')!).name).toBe('n1');
  }, 60000);

  it('baseUrl moves URLs and files; a url override moves the file', async () => {
    const root = site({
      'src/feed.js': feedTs(),
      'content/a.md': post,
      'content/b.md': '---\ntitle: B\nurl: /moved/here/\n---\nB',
      'content/sec/index.md': '---\ntitle: Sec\n---\nS',
    });
    const { get, names } = await run(root, {
      content: { dir: 'content', baseUrl: '/docs' },
    });
    expect(get('docs/a.md')).toContain('Body');
    expect(get('moved/here.md')).toContain('url: /moved/here');
    expect(get('docs/sec/index.md')).toContain('url: /docs/sec');
    expect(names).not.toContain('a.md');
    expect(get('feed.xml')).toContain('/docs/a');
  }, 60000);

  it('an index.md at the root of content produces index.md', async () => {
    const root = site({ 'content/index.md': '---\ntitle: Home\n---\nH' });
    const { get } = await run(root, { content: { dir: 'content' } });
    expect(get('index.md')).toContain('H');
  }, 60000);
});

describe('viteSeo output collisions', () => {
  it('fails naming both files when two entries produce the same .md', async () => {
    const root = site({
      'content/index.md': '---\ntitle: Home\n---\nH',
      'content/x.md': '---\ntitle: X\nurl: /index\n---\nX',
    });
    await expect(run(root, { content: { dir: 'content' } })).rejects.toThrow(
      /index\.md.*x\.md|x\.md.*index\.md/,
    );
  }, 60000);

  it('fails on duplicate content URLs', async () => {
    const root = site({
      'content/a.md': '# A',
      'content/a/index.md': '# A2',
    });
    await expect(run(root, { content: { dir: 'content' } })).rejects.toThrow(
      /Duplicate content URL/,
    );
  }, 60000);
});

async function dev(
  options: Parameters<typeof viteSeo>[0],
  root = contentSite,
  warns: string[] = [],
) {
  const server = await createServer({
    root,
    configFile: false,
    customLogger: captureLogger(warns),
    appType: 'custom',
    server: { middlewareMode: true, ws: false },
    plugins: [viteSeo(options)],
  });
  const call = (url: string) =>
    new Promise<{ status: number; type: string; body: string } | 'next'>(
      (resolve, reject) => {
        const headers: Record<string, string> = {};
        const res = {
          statusCode: 200,
          setHeader: (k: string, v: string) =>
            void (headers[k.toLowerCase()] = v),
          getHeader: (k: string) => headers[k.toLowerCase()],
          write: () => undefined,
          end: (c?: string) =>
            resolve({
              status: res.statusCode,
              type: headers['content-type'] ?? '',
              body: String(c ?? ''),
            }),
        };
        server.middlewares(
          { url, method: 'GET', headers: {} } as never,
          res as never,
          (err?: unknown) => (err ? reject(err) : resolve('next')),
        );
      },
    );
  return { server, call };
}

describe('viteSeo content dev', () => {
  it('serves feed, llms and markdown with the right MIME types and next() otherwise', async () => {
    const { server, call } = await dev({
      siteUrl: 'https://example.com',
      content: { dir: 'content' },
    });
    try {
      const feed = (await call('/feed.xml')) as {
        status: number;
        type: string;
        body: string;
      };
      expect(feed.status).toBe(200);
      expect(feed.type).toBe('application/rss+xml; charset=utf-8');
      expect(XMLValidator.validate(feed.body)).toBe(true);
      const llms = (await call('/llms.txt')) as { type: string; body: string };
      expect(llms.type).toBe('text/plain; charset=utf-8');
      const full = (await call('/llms-full.txt')) as {
        type: string;
        body: string;
      };
      expect(full.type).toBe('text/plain; charset=utf-8');
      expect(full.body).toContain('ABOUT-ROUTE-TEXT');
      const md = (await call('/blog/ciao.md')) as {
        type: string;
        body: string;
      };
      expect(md.type).toBe('text/markdown; charset=utf-8');
      expect(md.body).toContain('Post body');
      expect(((await call('/index.md')) as { type: string }).type).toBe(
        'text/markdown; charset=utf-8',
      );
      expect(((await call('/about.md')) as { body: string }).body).toContain(
        'ABOUT-ROUTE-TEXT',
      );
      expect(await call('/altro')).toBe('next');
      expect(await call('/missing.md')).toBe('next');
      expect(await call('/atom.xml')).toBe('next');
    } finally {
      await server.close();
    }
  }, 60000);

  it('serves atom and json feeds', async () => {
    const root = site({
      'src/feed.js': feedTs('formats: ["atom", "json"],'),
      'content/a.md': post,
    });
    const { server, call } = await dev({ content: { dir: 'content' } }, root);
    try {
      expect(((await call('/atom.xml')) as { type: string }).type).toBe(
        'application/atom+xml; charset=utf-8',
      );
      expect(((await call('/feed.json')) as { type: string }).type).toBe(
        'application/feed+json; charset=utf-8',
      );
      expect(await call('/feed.xml')).toBe('next');
    } finally {
      await server.close();
    }
  }, 60000);
});

describe('viteSeo dev regressions', () => {
  it('regenerates sitemap per request: an edited convention file shows on the next request', async () => {
    const root = site({
      'src/sitemap.js': `export default [{ url: "https://example.com/one" }];`,
    });
    const { server, call } = await dev({}, root);
    try {
      expect(((await call('/sitemap.xml')) as { body: string }).body).toContain(
        '/one',
      );
      writeFileSync(
        join(root, 'src/sitemap.js'),
        `export default [{ url: "https://example.com/two" }];`,
      );
      // Deterministic: invalidate the SSR module graph explicitly instead of waiting for chokidar.
      server.moduleGraph?.invalidateAll();
      (
        server as unknown as {
          environments?: { ssr?: { moduleGraph?: { invalidateAll(): void } } };
        }
      ).environments?.ssr?.moduleGraph?.invalidateAll();
      let body = ((await call('/sitemap.xml')) as { body: string }).body;
      for (let i = 0; i < 10 && !body.includes('/two'); i++) {
        await new Promise((r) => setTimeout(r, 50));
        body = ((await call('/sitemap.xml')) as { body: string }).body;
      }
      expect(body).toContain('/two');
    } finally {
      await server.close();
    }
  }, 60000);

  it('a broken route tree never breaks sitemap/robots/manifest in dev and warns once', async () => {
    const root = site({
      'src/routeTree.gen.ts': 'export const nothing = 1;',
      'src/sitemap.js': `export default [{ url: "https://example.com/a" }];`,
      'src/robots.js': `export default { rules: { userAgent: "*", allow: "/" } };`,
    });
    const warns: string[] = [];
    const { server, call } = await dev({}, root, warns);
    try {
      for (const url of ['/sitemap.xml', '/robots.txt', '/sitemap.xml']) {
        expect(((await call(url)) as { status: number }).status).toBe(200);
      }
      expect(warns.filter((w) => /no "routeTree" export/.test(w))).toHaveLength(
        1,
      );
    } finally {
      await server.close();
    }
  }, 60000);

  it('a healthy pipeline falls through for Vite module requests with a query', async () => {
    const root = site({ 'src/notes.md': '# n', 'content/a.md': post });
    const { server, call } = await dev({ content: { dir: 'content' } }, root);
    try {
      expect(await call('/src/notes.md?raw')).toBe('next');
    } finally {
      await server.close();
    }
  }, 60000);

  it('a broken pipeline neither breaks /src/notes.md?raw nor an unknown /x.md', async () => {
    const root = site({ 'src/notes.md': '# n' });
    const warns: string[] = [];
    const { server, call } = await dev(
      { content: { dir: 'nope' } },
      root,
      warns,
    );
    try {
      expect(await call('/src/notes.md?raw')).toBe('next');
      expect(await call('/x.md')).toBe('next');
      expect(await call('/y.md')).toBe('next');
      expect(warns).toHaveLength(1);
    } finally {
      await server.close();
    }
  }, 60000);
});

describe('viteSeo degraded dev context', () => {
  const treeSrc = () => {
    const treePath = join(
      dirname(fileURLToPath(import.meta.url)),
      '../../test-fixtures/prerender/tree',
    )
      .split('\\')
      .join('/');
    return `export { tree as routeTree } from "${treePath}";`;
  };

  it('reuses a degraded context for 10 s, then retries', async () => {
    const root = site({
      'src/routeTree.gen.ts': treeSrc(),
      'src/sitemap.js': `export default [{ url: "https://example.com/a" }];`,
    });
    const { server, call } = await dev({}, root);
    const spy = vi.mocked(prerenderRoutes);
    spy.mockClear();
    spy.mockImplementation(async () => {
      throw new Error('render exploded');
    });
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      await call('/sitemap.xml');
      await call('/sitemap.xml');
      expect(spy).toHaveBeenCalledTimes(1);
      vi.setSystemTime(Date.now() + 11_000);
      await call('/sitemap.xml');
      expect(spy).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
      spy.mockReset();
      await server.close();
    }
  }, 60000);

  it('transformIndexHtml does not build the context when there is no feed file', async () => {
    const root = site({ 'src/routeTree.gen.ts': treeSrc() });
    const { server } = await dev({}, root);
    const spy = vi.mocked(prerenderRoutes);
    spy.mockClear();
    spy.mockImplementation(async () => {
      throw new Error('render exploded');
    });
    try {
      await server.transformIndexHtml(
        '/',
        '<html><head></head><body></body></html>',
      );
      expect(spy).toHaveBeenCalledTimes(0);
    } finally {
      spy.mockReset();
      await server.close();
    }
  }, 60000);
});

describe('viteSeo prerender warnings', () => {
  async function runWarn(root: string, options: Parameters<typeof viteSeo>[0]) {
    const warns: string[] = [];
    const result = (await build({
      root,
      configFile: false,
      customLogger: captureLogger(warns),
      plugins: [viteSeo(options)],
      build: { write: false, outDir: join(root, 'dist') },
    })) as Rollup.RollupOutput | Rollup.RollupOutput[];
    const out = Array.isArray(result) ? result[0] : result;
    return { warns, names: out.output.map((o) => o.fileName) };
  }

  it('forwards prerender warnings of a throwing route and still builds', async () => {
    const treePath = join(
      dirname(fileURLToPath(import.meta.url)),
      '../../test-fixtures/prerender/tree',
    )
      .split('\\')
      .join('/');
    const root = site({
      'src/routeTree.gen.ts': `export { tree as routeTree } from "${treePath}";`,
    });
    const { warns, names } = await runWarn(root, {});
    expect(warns.some((w) => w.includes('"/boom"'))).toBe(true);
    expect(names).toContain('docs/guide.md');
    expect(names).not.toContain('boom.md');
  }, 60000);
});

describe('viteSeo pipeline', () => {
  const mpa = join(fixturesDir, 'mpa');
  const PROSE = 'A prerendered page says what it is about. '.repeat(30);
  const page = (title: string, body = '') =>
    `<!doctype html><html lang="en"><head><title>${title}</title><meta name="description" content="On ${title}."></head><body><main><h1>${title}</h1><p>${PROSE}</p>${body}</main></body></html>`;

  /** Builds `input`, by default the two pages of the mpa fixture, to disk. */
  async function buildPages(
    options: Parameters<typeof viteSeo>[0],
    root = mpa,
    input = ['index.html', 'about/index.html'],
    config: {
      base?: string;
      outDir?: string;
      emptyOutDir?: boolean;
      before?: Plugin;
      after?: Plugin;
      logs?: { warns: string[]; errors: string[] };
    } = {},
  ) {
    const outDir =
      config.outDir ?? mkdtempSync(join(tmpdir(), 'vite-seo-out-'));
    dirs.push(outDir);
    const infos: string[] = [];
    const { warns, errors } = config.logs ?? { warns: [], errors: [] };
    const logger = captureLogger(warns);
    logger.info = (m) => void infos.push(m);
    logger.error = (m) => void errors.push(m);
    await build({
      root,
      configFile: false,
      base: config.base,
      customLogger: logger,
      plugins: [config.before, viteSeo(options), config.after],
      build: {
        outDir,
        emptyOutDir: config.emptyOutDir ?? true,
        rollupOptions: { input: input.map((file) => join(root, file)) },
      },
    });
    return {
      read: (file: string) => readFileSync(join(outDir, file), 'utf8'),
      exists: (file: string) => existsSync(join(outDir, file)),
      infos: infos.join('\n'),
      warns: warns.join('\n'),
      outDir,
    };
  }
  const locs = (xml: string) =>
    [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);

  it('pipeline runs after a later post buildApp hook writes the pages', async () => {
    const root = site({});
    const dist = join(root, 'dist');
    const builder = await createBuilder({
      root,
      configFile: false,
      logLevel: 'silent',
      plugins: [
        viteSeo(withSite),
        {
          name: 'fake-prerender',
          enforce: 'post',
          buildApp: {
            order: 'post',
            handler: async () => {
              await new Promise((r) => setTimeout(r, 50));
              mkdirSync(join(dist, 'about'), { recursive: true });
              writeFileSync(join(dist, 'about/index.html'), page('About'));
            },
          },
        },
      ],
      // As TanStack Start does: without it Vite builds after every hook.
      builder: {
        buildApp: async (b) => void (await b.build(b.environments.client!)),
      },
      build: { outDir: dist },
    });
    await builder.buildApp();
    expect(existsSync(join(dist, 'about.md'))).toBe(true);
    expect(locs(readFileSync(join(dist, 'sitemap.xml'), 'utf8'))).toContain(
      'https://example.com/about',
    );
    expect(existsSync(join(dist, 'site-manifest.json'))).toBe(true);
    expect(existsSync(join(dist, '.vite-seo'))).toBe(false);
  }, 60000);

  it('waits for buildApp when each environment loads its own config', async () => {
    // From a config file every environment gets new plugin objects.
    const root = site({ 'package.json': '{ "type": "module" }' });
    const plugin = join(dirname(fileURLToPath(import.meta.url)), 'index.ts');
    writeFileSync(
      join(root, 'vite.config.ts'),
      `import { mkdirSync, writeFileSync } from 'node:fs';
import { viteSeo } from ${JSON.stringify(plugin.split('\\').join('/'))};
export default {
  builder: { buildApp: (b) => b.build(b.environments.client) },
  plugins: [viteSeo({ siteUrl: 'https://example.com' }), {
    name: 'fake-prerender',
    enforce: 'post',
    buildApp: { order: 'post', handler: () => {
      mkdirSync(${JSON.stringify(join(root, 'dist/about'))}, { recursive: true });
      writeFileSync(${JSON.stringify(join(root, 'dist/about/index.html'))}, ${JSON.stringify(page('About'))});
    } },
  }],
};`,
    );
    const builder = await createBuilder(
      { root, logLevel: 'silent', configLoader: 'runner' },
      null as never,
    );
    await builder.buildApp();
    expect(existsSync(join(root, 'dist/about.md'))).toBe(true);
    expect(existsSync(join(root, 'dist/.vite-seo'))).toBe(false);
  }, 60000);

  it('plain multi-page build: closeBundle runs the pipeline', async () => {
    const { read, exists, infos } = await buildPages(withSite);
    expect(read('robots.txt')).toBe(
      robotsTxt(DEFAULT_ROBOTS, 'https://example.com/sitemap.xml'),
    );
    expect(read('about/index.html')).toContain(
      '<link rel="canonical" href="https://example.com/about">',
    );
    expect(locs(read('sitemap.xml'))).toEqual([
      'https://example.com/',
      'https://example.com/about',
    ]);
    expect(exists('site-manifest.json')).toBe(true);
    expect(exists('.vite-seo')).toBe(false);
    expect(infos).toContain('addition(s) on 2 page(s)');
  }, 60000);

  it.each(['before', 'after'] as const)(
    'has the pages a plugin listed %s it writes in closeBundle',
    async (order) => {
      const outDir = mkdtempSync(join(tmpdir(), 'vite-seo-out-'));
      const late: Plugin = {
        name: 'late-prerender',
        async closeBundle() {
          await new Promise((r) => setTimeout(r, 50));
          mkdirSync(join(outDir, 'late'), { recursive: true });
          writeFileSync(join(outDir, 'late/index.html'), page('Late'));
        },
      };
      const { read } = await buildPages(withSite, mpa, undefined, {
        outDir,
        [order]: late,
      });
      expect(locs(read('sitemap.xml'))).toContain('https://example.com/late');
      expect(read('late/index.html')).toContain('rel="canonical"');
    },
    60000,
  );

  it("does not hide another plugin's build error", async () => {
    const after: Plugin = {
      name: 'broken',
      generateBundle() {
        throw new Error('REAL ERROR');
      },
    };
    const outDir = join(site({}), 'never-written');
    await expect(
      buildPages(withSite, mpa, undefined, { outDir, after }),
    ).rejects.toThrow('REAL ERROR');
  }, 60000);

  it.each([undefined, false] as const)(
    'stops over the output of an earlier build (manifest: %s)',
    async (manifest) => {
      const options = { ...withSite, manifest };
      const { outDir, read } = await buildPages(options);
      const before = read('sitemap.xml');
      const again = (emptyOutDir: boolean) =>
        buildPages(options, mpa, undefined, { outDir, emptyOutDir });
      await expect(again(false)).rejects.toThrow(/build\.emptyOutDir: true/);
      expect(read('sitemap.xml')).toBe(before);
      await expect(again(true)).resolves.toBeDefined();
    },
    60000,
  );

  it('warns when "manifest: false" hides an unusable siteUrl', async () => {
    const { warns, exists } = await buildPages({
      siteUrl: 'https://example.com/repo',
      manifest: false,
    });
    expect(warns).toContain('"siteUrl" must be an http(s) origin');
    expect(exists('robots.txt')).toBe(false);
  }, 60000);

  it("rejects pipeline: 'cli' with manifest: false", () => {
    expect(() =>
      viteSeo({ ...withSite, pipeline: 'cli', manifest: false }),
    ).toThrow(/pipeline: "cli".*manifest: false/);
  });

  describe('under a Vite base', () => {
    const links = '<a href="/repo/">Home</a> <a href="/repo/about/">About</a>';
    const files = {
      'index.html': page('Home', links),
      'about/index.html': page('About', links),
      'src/sitemap.js':
        'export default [{ url: "https://example.com/repo/about", priority: 0.7, lastModified: "2026-05-05" }];',
      'src/robots.js':
        'export default { rules: { userAgent: "*", allow: "/" } };',
      'src/llms.js':
        'export default { title: "T", sections: [{ title: "S", links: [{ title: "A", url: "/about" }, { title: "B", url: "/repo/about.md" }] }] };',
    };
    const about = 'https://example.com/repo/about';

    it.each(['/repo/', 'https://example.com/repo/'])(
      'writes the URLs of the site with base %s',
      async (base) => {
        const { read, warns } = await buildPages(
          withSite,
          site(files),
          undefined,
          { base },
        );
        const html = read('about/index.html');
        expect(html).toContain(`rel="canonical" href="${about}"`);
        expect(html).toContain('href="/repo/about.md"');
        expect(locs(read('sitemap.xml'))).toEqual([
          'https://example.com/repo/',
          about,
        ]);
        expect(read('sitemap.xml')).toContain('<priority>0.7</priority>');
        expect(warns).not.toContain('left out');
        expect(read('robots.txt')).toContain(
          'Sitemap: https://example.com/repo/sitemap.xml',
        );
        expect(read('llms.txt')).toContain(`(${about})`);
        expect(read('llms.txt')).toContain(`(${about}.md)`);
        const manifest = JSON.parse(read('site-manifest.json'));
        expect(manifest.origin).toBe('https://example.com');
        expect(manifest.routes).toMatchObject([
          { path: '/', lastmod: '2026-05-05' },
          { path: '/about', lastmod: '2026-05-05' },
        ]);
      },
      60000,
    );

    it('a base elsewhere or relative is not that of the pages', async () => {
      for (const base of ['https://cdn.example/x/', './']) {
        const { read } = await buildPages(withSite, mpa, undefined, { base });
        expect(read('about/index.html')).toContain(
          'rel="canonical" href="https://example.com/about"',
        );
      }
    }, 60000);

    it('finalize knows the base too', async () => {
      const { outDir, read } = await buildPages(
        { ...withSite, pipeline: 'cli' },
        site(files),
        undefined,
        { base: '/repo/' },
      );
      expect(await finalize(['finalize', outDir], () => undefined)).toBe(0);
      expect(locs(read('sitemap.xml'))).toContain(about);
      expect(read('about/index.html')).toContain(`href="${about}"`);
    }, 60000);
  });

  it('logs the report as errors or warnings, whatever the log level', async () => {
    const root = site({
      'index.html': page('Home', '<a href="/missing">Gone</a>'),
    });
    const logs = { warns: [] as string[], errors: [] as string[] };
    await expect(
      buildPages(withSite, root, ['index.html'], { logs }),
    ).rejects.toThrow(/1 error/);
    expect(logs.errors.join('\n')).toContain('link-broken');
    const { warns } = await buildPages(
      { ...withSite, check: { rules: { 'link-broken': 'warning' } } },
      root,
      ['index.html'],
    );
    expect(warns).toContain('link-broken');
  }, 60000);

  it('runs in "vite build", which builds after the buildApp hooks', async () => {
    const root = site({ 'index.html': page('Home') });
    // The arguments of the command line.
    const builder = await createBuilder(
      {
        root,
        configFile: false,
        logLevel: 'silent',
        plugins: [viteSeo(withSite)],
      },
      null as never,
    );
    await builder.buildApp();
    expect(existsSync(join(root, 'dist/index.md'))).toBe(true);
    expect(existsSync(join(root, 'dist/.vite-seo'))).toBe(false);
  }, 60000);

  it('manifest: false still runs the pipeline, over the sitemap of sitemap.ts', async () => {
    const root = site({
      'src/sitemap.js': `export default [{ url: "https://example.com/" }];`,
      'about/index.html': page('About', '<a href="/">Home</a>'),
    });
    const { read, exists } = await buildPages(
      { ...withSite, manifest: false },
      root,
    );
    expect(locs(read('sitemap.xml'))).toEqual(['https://example.com/']);
    expect(exists('site-manifest.json')).toBe(false);
    expect(exists('about.md')).toBe(true);
  }, 60000);

  it('manifest: false hashes and lists slash URLs as published', async () => {
    const slashed = page('About', '<a href="/">Home</a>').replace(
      '</head>',
      '<link rel="canonical" href="https://example.com/about/"></head>',
    );
    for (const kept of [true, false]) {
      const urls = ['https://example.com/', 'https://example.com/about/'];
      const { read } = await buildPages(
        { ...withSite, manifest: false },
        site({
          'index.html': page('Home', '<a href="/about/">About</a>'),
          'about/index.html': slashed,
          ...(kept && {
            'public/sitemap.xml': `<urlset>${urls.map((url) => `<url><loc>${url}</loc></url>`).join('')}</urlset>`,
          }),
        }),
      );
      expect(locs(read('sitemap.xml'))).toEqual(urls);
      expect(Object.keys(JSON.parse(read(HASHES_FILE)).pages)).toEqual([
        '/',
        '/about/',
      ]);
    }
  }, 60000);

  it('hands the content and llms.ts to the pipeline', async () => {
    const root = site({
      'index.html': page('Home', '<a href="/a">A</a>'),
      'a/index.html': page('A', '<a href="/">Home</a>'),
      'content/a.md':
        '---\ntitle: A\ndate: 2026-01-01\nupdated: 2026-02-02\n---\nFrom the source',
      'src/llms.js': `export default (ctx) => ({ title: "Mine", sections: [{ title: "S", links: [...ctx.content.map((e) => ({ title: e.title, url: e.url })), { title: "X", url: "/secret/x" }] }] });`,
    });
    const { read } = await buildPages(
      {
        ...withSite,
        content: { dir: 'content' },
        llms: { exclude: ['/secret'] },
      },
      root,
      ['index.html', 'a/index.html'],
    );
    expect(read('a.md')).toContain('From the source');
    expect(read('sitemap.xml')).toContain(
      '<lastmod>2026-02-02T00:00:00.000Z</lastmod>',
    );
    expect(read('llms.txt')).toContain('# Mine');
    expect(read('llms.txt')).toContain('https://example.com/a');
    expect(read('llms.txt')).not.toContain('/secret');
  }, 60000);

  it('says when the robots option meets a robots.txt of the build', async () => {
    const root = site({
      'index.html': page('Home'),
      'public/robots.txt': 'User-agent: GPTBot\n',
    });
    const infos = async (options: Parameters<typeof viteSeo>[0]) =>
      (await buildPages(options, root, ['index.html'])).infos;
    const notice = 'robots.txt already in the build is kept';
    const robots = { aiTraining: true };
    expect(await infos({ ...withSite, robots })).toContain(notice);
    expect(await infos(withSite)).not.toContain(notice);
  }, 60000);

  it('fails the build on check errors', async () => {
    const root = site({
      'index.html': page('Home', '<a href="/missing">Gone</a>'),
    });
    await expect(buildPages(withSite, root, ['index.html'])).rejects.toThrow(
      /vite-seo check: 1 error/,
    );
    await expect(
      buildPages({ ...withSite, check: false }, root, ['index.html']),
    ).resolves.toBeDefined();
  }, 60000);

  it("a user adapter's markdown wins over the HTML copy", async () => {
    const seen: unknown[] = [];
    const { read } = await buildPages({
      ...withSite,
      adapters: [
        {
          name: 'cms',
          collect: async ({ root, siteUrl, load }) => {
            seen.push(root.replace(/\\/g, '/'), siteUrl, typeof load);
            return {
              markdown: [
                { path: '/about', body: '# By the CMS\n', from: 'cms' },
              ],
              lastmod: { '/about': '2026-05-06' },
            };
          },
        },
      ],
    });
    expect(read('about.md')).toBe('# By the CMS\n');
    expect(read('sitemap.xml')).toContain('<lastmod>2026-05-06</lastmod>');
    expect(seen).toEqual([
      mpa.replace(/\\/g, '/'),
      'https://example.com',
      'function',
    ]);
  }, 60000);

  it("pipeline: 'cli' leaves the work to finalize", async () => {
    const root = site({
      'index.html': page('Home'),
      'content/index.md': '---\ntitle: Home\n---\nH',
    });
    const { read, exists } = await buildPages(
      {
        ...withSite,
        content: { dir: 'content' },
        pipeline: 'cli',
        complete: { graph: false },
      },
      root,
      ['index.html'],
    );
    expect(exists('site-manifest.json')).toBe(false);
    const { pipeline } = JSON.parse(read(INPUTS));
    expect(pipeline.markdown.sources).toMatchObject([
      { path: '/', file: 'index.md' },
    ]);
    expect(pipeline.complete).toMatchObject({ graph: false, canonical: true });
  }, 60000);

  it("pipeline: 'cli' needs nothing but siteUrl", async () => {
    // The sample of the readme.
    const { outDir, read, exists } = await buildPages({
      siteUrl: 'https://example.com',
      pipeline: 'cli',
    });
    expect(exists('site-manifest.json')).toBe(false);
    expect(await finalize(['finalize', outDir], () => undefined)).toBe(0);
    expect(exists(INPUTS)).toBe(false);
    expect(exists('site-manifest.json')).toBe(true);
    expect(locs(read('sitemap.xml'))).toEqual([
      'https://example.com/',
      'https://example.com/about',
    ]);
  }, 60000);

  it("pipeline: 'cli' runs an adapter that only collects", async () => {
    const collect = async () => ({
      markdown: [{ path: '/about', body: '# By the CMS\n', from: 'cms' }],
      lastmod: { '/about': '2026-05-06' },
    });
    const { outDir, read } = await buildPages({
      ...withSite,
      pipeline: 'cli',
      adapters: [{ name: 'cms', collect }],
    });
    expect(await finalize(['finalize', outDir], () => undefined)).toBe(0);
    expect(read('about.md')).toBe('# By the CMS\n');
    expect(read('sitemap.xml')).toContain('<lastmod>2026-05-06</lastmod>');
  }, 60000);

  describe('indexnow', () => {
    const indexnow = { key: 'test-key-1234' };
    const file = 'test-key-1234.txt';

    it('never uses the network', async () => {
      const fetch = vi.fn(() => {
        throw new Error('no network in a build');
      });
      vi.stubGlobal('fetch', fetch);
      try {
        const { read } = await buildPages({ ...withSite, indexnow });
        expect(read(file)).toBe(indexnow.key);
        expect(fetch).not.toHaveBeenCalled();
      } finally {
        vi.unstubAllGlobals();
      }
    }, 60000);

    it("finalize writes the key file of pipeline: 'cli'", async () => {
      const { outDir, read, exists } = await buildPages({
        ...withSite,
        indexnow,
        manifest: {},
        pipeline: 'cli',
      });
      expect(exists(file)).toBe(false);
      expect(await finalize(['finalize', outDir], () => undefined)).toBe(0);
      expect(read(file)).toBe(indexnow.key);
    }, 60000);

    it('rejects a wrong key, and a build without hashes', () => {
      expect(() => viteSeo({ indexnow: { key: 'short' } })).toThrow(
        'vite-seo: "indexnow.key" must be 8 to 128 characters of a-z, A-Z, 0-9 and "-"',
      );
      expect(() => viteSeo({ indexnow, hashes: false })).toThrow(
        'vite-seo: "indexnow" needs "hashes"',
      );
    });
  });

  it('viteSeo() is still one plugin', async () => {
    const plugin = viteSeo(withSite);
    expect(Array.isArray(plugin)).toBe(false);
    expect(plugin.name).toBe('vite-seo');
    const later = { name: 'later', enforce: 'post' as const };
    const config = await resolveConfig(
      { root: mpa, configFile: false, plugins: [plugin, later] },
      'build',
    );
    expect(config.plugins.at(-1)?.name).toBe('vite-seo:pipeline');
    const dev = await resolveConfig(
      { root: mpa, configFile: false, plugins: [viteSeo(withSite)] },
      'serve',
    );
    expect(dev.plugins.map((p) => p.name)).not.toContain('vite-seo:pipeline');
  }, 60000);
});

describe('viteSeo adapters', () => {
  const entry = (url: string, title = url): ContentEntry => ({
    slug: url.slice(1),
    url,
    title,
    tags: [],
    body: 'Body',
    file: `x:${url}`,
  });
  const llmsTs = `export default (ctx) => ({ title: 'S', sections: [{ title: 'P', links: ctx.pages.map((p) => ({ title: p.title, url: p.url })) }] });`;

  async function logged(root: string, options: Parameters<typeof viteSeo>[0]) {
    const warns: string[] = [];
    const { output } = (await build({
      root,
      configFile: false,
      customLogger: captureLogger(warns),
      plugins: [viteSeo(options)],
      build: { write: false, outDir: join(root, 'dist') },
    })) as Rollup.RollupOutput;
    const files = new Map(
      output.map((o) => [
        o.fileName,
        o.type === 'asset' ? String(o.source) : o.code,
      ]),
    );
    return { warns, files };
  }
  const deprecations = (warns: string[]) =>
    warns.filter((w) => w.includes(DEPRECATED));

  it('the 0.2 config gives the same files as tanstack()', async () => {
    const options = { ...withSite, content: { dir: 'content' } };
    const old = await logged(contentSite, options);
    const now = await logged(contentSite, {
      ...options,
      adapters: [tanstack()],
    });
    expect(old.files.get('about.md')).toContain('ABOUT-ROUTE-TEXT');
    expect(now.files).toEqual(old.files);
    expect(deprecations(old.warns)).toHaveLength(1);
    expect(now.warns.join('\n')).not.toContain('deprecated');
  }, 60000);

  it('pages of an adapter reach the convention files', async () => {
    const { files } = await logged(site({ 'src/llms.ts': llmsTs }), {
      adapters: [{ name: 'x', routes: async () => ({ pages: [entry('/p')] }) }],
    });
    expect(files.get('llms.txt')).toContain('(/p)');
  }, 60000);

  it('the page of an adapter may end with a slash', async () => {
    const { files } = await logged(
      site({
        'src/llms.ts': llmsTs,
        'content/a.md': '---\ntitle: A\n---\nFrom the source',
      }),
      {
        content: { dir: 'content' },
        adapters: [
          {
            name: 'x',
            routes: async () => ({ pages: [entry('/p/'), entry('/a/')] }),
          },
        ],
      },
    );
    const copies = [...files.keys()].filter((name) => name.endsWith('.md'));
    expect(copies.sort()).toEqual(['a.md', 'p.md']);
    expect(files.get('a.md')).toContain('From the source');
    expect(files.get('llms.txt')).toContain('(/p)');
  }, 60000);

  it('the first adapter wins a page and a template', async () => {
    const adapter = (name: string) => ({
      name,
      routes: async () => ({
        pages: [entry('/p', `by ${name}`)],
        templates: [{ path: '/t/$id', dynamic: true }],
      }),
    });
    const { files } = await logged(site({ 'src/llms.ts': llmsTs }), {
      ...withSite,
      adapters: [adapter('one'), adapter('two')],
    });
    expect(files.get('llms.txt')).toContain('by one');
    expect(files.get('llms.txt')).not.toContain('by two');
    expect(JSON.parse(files.get(INPUTS)!).templates).toEqual([
      { path: '/t/$id', dynamic: true },
    ]);
  }, 60000);

  it('an adapter that fails breaks the build, not dev', async () => {
    const root = site({ 'src/sitemap.js': sitemapTs });
    const routes = async () => {
      throw new Error('boom');
    };
    const options = { adapters: [{ name: 'x', routes }] };
    await expect(logged(root, options)).rejects.toThrow('boom');
    const warns: string[] = [];
    const { server, call } = await dev(options, root, warns);
    try {
      expect(await call('/sitemap.xml')).toMatchObject({ status: 200 });
      expect(warns.join('\n')).toContain('boom');
    } finally {
      await server.close();
    }
  }, 60000);

  it('an adapter runs once per hook', async () => {
    const root = site({
      'src/sitemap.js': sitemapTs,
      'src/server.js': 'export default 1;',
    });
    const collect = vi.fn(async () => ({}));
    const builder = await createBuilder({
      root,
      configFile: false,
      logLevel: 'silent',
      plugins: [
        viteSeo({
          ...withSite,
          pipeline: 'cli',
          adapters: [{ name: 'x', collect }],
        }),
      ],
      environments: {
        client: { build: { outDir: join(root, 'dist/client') } },
        ssr: {
          build: {
            outDir: join(root, 'dist/server'),
            rollupOptions: { input: join(root, 'src/server.js') },
          },
        },
      },
    });
    await builder.build(builder.environments.client!);
    await builder.build(builder.environments.ssr!);
    expect(collect).toHaveBeenCalledTimes(1);
    expect(collect).toHaveBeenCalledWith(
      expect.objectContaining({ mode: 'build', warn: expect.any(Function) }),
    );
  }, 60000);

  it('old options beside tanstack() are ignored with a warning', async () => {
    const { warns } = await logged(contentSite, {
      adapters: [tanstack()],
      routeTree: 'src/none.ts',
    });
    expect(
      warns.filter((w) =>
        w.includes(
          'vite-seo: "routeTree" and "markdown.prerender" are ignored: tanstack() takes its own options',
        ),
      ),
    ).toHaveLength(1);
    expect(deprecations(warns)).toEqual([]);
  }, 60000);

  it('prerender without a route tree is said to have no effect', async () => {
    const { warns } = await logged(join(fixturesDir, 'none'), {
      markdown: { prerender: false },
    });
    expect(warns).toContain(
      'vite-seo: "markdown.prerender" has no effect without a route tree: remove it',
    );
    // tanstack() would fail this build.
    expect(warns.join('\n')).not.toContain('tanstack()');
  }, 60000);
});
