import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { correctPage } from '../check/test-helpers';
import type { ManifestInputs } from '../manifest/collect';
import { parseDocument } from './main';
import {
  ALREADY_FINALIZED,
  type PipelineOptions,
  defaultPipelineOptions,
  runPipeline,
} from './pipeline';

const ORIGIN = 'https://example.com';
const NOT_FOUND =
  '<html><head><meta name="robots" content="noindex"></head><body><main>Not found</main></body></html>';
const dirs: string[] = [];

afterEach(async () => {
  vi.unstubAllEnvs();
  await Promise.all(
    dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })),
  );
});

async function dir(files: Record<string, string>): Promise<string> {
  const dist = await mkdtemp(join(tmpdir(), 'vite-seo-pipeline-'));
  dirs.push(dist);
  for (const [name, body] of Object.entries(files)) {
    await mkdir(dirname(join(dist, name)), { recursive: true });
    await writeFile(join(dist, name), body);
  }
  return dist;
}

/** A page with neither canonical nor markdown link. */
const bare = (path: string) =>
  correctPage(path, { canonical: '', markdown: '' });

const files = (more: Record<string, string> = {}) => ({
  'index.html': bare('/'),
  'blog/index.html': bare('/blog'),
  'blog/post/index.html': bare('/blog/post'),
  '404.html': NOT_FOUND,
  'assets/app.js': 'console.log("app");\n'.repeat(100),
  'cover.png': '',
  ...more,
});

const manifest = (
  options: Partial<ManifestInputs['options']> = {},
): ManifestInputs => ({
  origin: ORIGIN,
  options: {
    trailingSlash: 'never',
    aliasHosts: [],
    precompress: true,
    ...options,
  },
  templates: [],
  lastmod: {},
  sitemap: {},
  redirects: [],
});

/** A manifest with the given dates of `sitemap.ts`. */
const inputs = (lastmod: Record<string, string>): ManifestInputs => ({
  ...manifest(),
  lastmod,
});

const run = (
  dist: string,
  options: Partial<PipelineOptions> = {},
  inputs: ManifestInputs | undefined = manifest(),
) =>
  runPipeline(dist, {
    origin: ORIGIN,
    manifest: inputs,
    options: { ...defaultPipelineOptions(), ...options },
  });

const withoutManifest = (
  dist: string,
  options: Partial<PipelineOptions> = {},
  origin = ORIGIN,
) =>
  runPipeline(dist, {
    origin,
    options: { ...defaultPipelineOptions(), ...options },
  });

const read = (dist: string, file: string) => readFile(join(dist, file), 'utf8');
const exists = (dist: string, file: string) =>
  stat(join(dist, file)).then(
    () => true,
    () => false,
  );

/** Every file under `dist`, by its path. */
async function tree(dist: string): Promise<Map<string, Buffer>> {
  const entries = await readdir(dist, { recursive: true, withFileTypes: true });
  const out = new Map<string, Buffer>();
  for (const entry of entries.filter((e) => e.isFile())) {
    const file = join(entry.parentPath, entry.name);
    out.set(file.slice(dist.length), await readFile(file));
  }
  return out;
}

// The disk may be busy with other work.
describe('runPipeline', { timeout: 30000 }, () => {
  it('writes copies, robots, llms, sitemap, manifest and hashes', async () => {
    const dist = await dir(files({ '.vite-seo/manifest-inputs.json': '{}' }));
    const { report, added, written, site } = await run(dist);
    const outputs = [
      'index.md',
      'blog.md',
      'blog/post.md',
      'robots.txt',
      'llms.txt',
      'llms-full.txt',
      'sitemap.xml',
      'site-manifest.json',
      'vite-seo.hashes.json',
    ];
    for (const file of outputs) expect(await exists(dist, file)).toBe(true);
    expect(written).toEqual(expect.arrayContaining(outputs));
    expect(written).toContain('blog/post/index.html');
    expect(await exists(dist, '404.md')).toBe(false);
    expect(await exists(dist, '.vite-seo')).toBe(false);
    expect(await exists(dist, 'assets/app.js.br')).toBe(true);

    const post = await read(dist, 'blog/post/index.html');
    expect(post).toContain(
      '<link rel="canonical" href="https://example.com/blog/post">',
    );
    expect(post).toContain(
      '<link rel="alternate" type="text/markdown" href="/blog/post.md">',
    );
    expect(await read(dist, 'robots.txt')).toContain(
      'Sitemap: https://example.com/sitemap.xml',
    );
    expect(site.robots?.sitemaps).toEqual(['https://example.com/sitemap.xml']);
    const hashes = JSON.parse(await read(dist, 'vite-seo.hashes.json'));
    expect(Object.keys(hashes.pages)).toEqual(['/', '/blog', '/blog/post']);
    expect(added.map(({ page }) => page)).toContain('/blog/post');
    expect(report?.errors).toBe(0);
  });

  it('keeps files already in the build', async () => {
    const own = {
      'robots.txt': 'User-agent: *\r\nAllow: /\r\n',
      'blog/post.md': '# By hand\n',
      'llms.txt': '# Mine\n',
    };
    const dist = await dir(files(own));
    const { notices } = await run(dist);
    for (const [file, body] of Object.entries(own))
      expect(await read(dist, file)).toBe(body);
    expect(notices).toContain('kept blog/post.md already in the build');
    expect(await read(dist, 'blog/post/index.html')).toContain(
      'type="text/markdown" href="/blog/post.md"',
    );
  });

  it('says so when robots switches meet a robots.txt of the build', async () => {
    const own = { 'robots.txt': 'User-agent: *\nAllow: /\n' };
    const notice = 'robots.txt already in the build is kept';
    const robots = { search: true, aiSearch: true, aiTraining: false };
    const set = await run(await dir(files(own)), { robots });
    expect(set.notices).toContain(notice);
    expect((await run(await dir(files(own)))).notices).not.toContain(notice);
  });

  it('says so for robots set by the user, whatever its switches', async () => {
    const dist = await dir(files({ 'robots.txt': 'User-agent: GPTBot\n' }));
    const { notices } = await run(dist, { robotsSet: true });
    expect(notices).toContain('robots.txt already in the build is kept');
  });

  it('a date that completion adds does not outrank the content date', async () => {
    const post = correctPage('/post', {
      jsonLd: { '@type': 'BlogPosting', '@id': `${ORIGIN}/post#article` },
      body: '<time datetime="2024-01-01">1 January 2024</time>',
    });
    const options = { contentLastmod: { '/post': '2026-06-06' } };
    for (const start of [run, withoutManifest]) {
      const dist = await dir({ 'post/index.html': post });
      await start(dist, options);
      expect(await read(dist, 'post/index.html')).toContain(
        '"datePublished":"2024-01-01"',
      );
      expect(await read(dist, 'sitemap.xml')).toContain(
        '<lastmod>2026-06-06</lastmod>',
      );
    }
  });

  it('writes a markdown source into a directory not in the build', async () => {
    const dist = await dir({ 'about.html': bare('/about') });
    const source = {
      path: '/about',
      file: 'about/index.md',
      body: '# About',
      from: 'content',
    };
    await withoutManifest(dist, {
      markdown: { fromHtml: true, sources: [source] },
    });
    expect(await read(dist, 'about/index.md')).toContain('# About');
  });

  it('writes nothing for the outputs turned off', async () => {
    const dist = await dir(files());
    const before = await read(dist, 'index.html');
    const { added, report } = await run(dist, {
      robots: false,
      llms: false,
      markdown: { fromHtml: false, sources: [] },
      complete: false,
      check: false,
      hashes: false,
    });
    for (const file of [
      'robots.txt',
      'llms.txt',
      'index.md',
      'vite-seo.hashes.json',
    ])
      expect(await exists(dist, file)).toBe(false);
    expect(await read(dist, 'index.html')).toBe(before);
    expect(added).toEqual([]);
    expect(report).toBeUndefined();
  });

  it('a SPA shell is not completed', async () => {
    const shell =
      '<!doctype html><html><head><title>App</title></head><body><div id="app"></div></body></html>';
    const dist = await dir({ 'index.html': shell });
    const { notices, added, report } = await run(dist);
    expect(await read(dist, 'index.html')).toBe(shell);
    expect(added).toEqual([]);
    expect(notices).toContain(
      'no prerendered pages; generate and complete skipped',
    );
    expect(await exists(dist, 'index.md')).toBe(false);
    expect(await exists(dist, 'llms.txt')).toBe(false);
    expect(report?.errors).toBe(0);
  });

  it('leaves a page that is not UTF-8 as it is, with a notice', async () => {
    const dist = await dir(files());
    const latin1 = Buffer.from(
      bare('/old').replace('About old', 'Café'),
      'latin1',
    );
    await mkdir(join(dist, 'old'));
    await writeFile(join(dist, 'old/index.html'), latin1);
    const { notices } = await run(dist);
    expect(latin1.equals(await readFile(join(dist, 'old/index.html')))).toBe(
      true,
    );
    expect(notices).toContain('nothing added to /old: it is not UTF-8');
  });

  it('writes the content of a client-only site', async () => {
    const dist = await dir({
      'index.html':
        '<html><head><title>App</title></head><body><div id="app"></div></body></html>',
    });
    await run(dist, {
      markdown: {
        fromHtml: true,
        sources: [
          {
            path: '/blog/post',
            file: 'blog/post.md',
            body: '# Post\n',
            from: 'content',
          },
        ],
      },
      llms: {
        exclude: [],
        source: {
          title: 'App',
          sections: [
            { title: 'Blog', links: [{ title: 'Post', url: '/blog/post.md' }] },
          ],
        },
      },
    });
    expect(await read(dist, 'llms.txt')).toContain('/blog/post.md');
    expect(await read(dist, 'blog/post.md')).toBe('# Post\n');
    expect(await read(dist, 'llms-full.txt')).toContain('# Post');
  });

  it('the check sees the completed pages', async () => {
    const { report } = await run(await dir(files()));
    const rules = report?.findings.map(({ rule }) => rule);
    expect(rules).not.toContain('canonical-missing');
    expect(rules).not.toContain('markdown-missing');
  });

  it('refuses a build that is already finalized', async () => {
    const dist = await dir(files());
    await run(dist);
    const before = await tree(dist);
    await expect(run(dist)).rejects.toThrow(`${dist} ${ALREADY_FINALIZED}`);
    expect(await tree(dist)).toEqual(before);
  });

  it('changes nothing when another sitemap.xml is in the build', async () => {
    const dist = await dir(files({ 'sitemap.xml': '<urlset></urlset>' }));
    const before = await tree(dist);
    await expect(run(dist)).rejects.toThrow(/sitemap\.enabled/);
    expect(await tree(dist)).toEqual(before);
  });

  it('is deterministic', async () => {
    vi.stubEnv('SOURCE_DATE_EPOCH', '1767225600');
    const a = await dir(files());
    const b = await mkdtemp(join(tmpdir(), 'vite-seo-pipeline-'));
    dirs.push(b);
    await cp(a, b, { recursive: true });
    await run(a);
    await run(b);
    const [first, second] = [await tree(a), await tree(b)];
    expect([...first.keys()].sort()).toEqual([...second.keys()].sort());
    for (const [file, body] of first)
      expect(second.get(file)?.equals(body), file).toBe(true);
    expect(JSON.parse(await read(a, 'site-manifest.json')).generatedAt).toBe(
      '2026-01-01T00:00:00.000Z',
    );
  });

  // Not in seconds: the same work takes a busy machine several times as long.
  it(
    'costs a few times what reading, parsing and writing 1,000 pages does',
    { timeout: 120000 },
    async () => {
      const cpu = async (work: () => unknown) => {
        const start = process.cpuUsage();
        await work();
        const { user, system } = process.cpuUsage(start);
        return (user + system) / 1000;
      };
      const pages = Object.fromEntries(
        Array.from({ length: 1000 }, (_, i) => [
          `blog/p${i}/index.html`,
          bare(`/blog/p${i}`),
        ]),
      );
      const dist = await dir(files(pages));
      const least = async () => {
        for (const file of Object.keys(pages)) {
          const html = await read(dist, file);
          parseDocument(html);
          await writeFile(join(dist, file), html);
        }
      };
      // Before and after, as the load may change meanwhile.
      const before = await cpu(least);
      const pipeline = await cpu(() =>
        run(dist, {}, manifest({ precompress: false })),
      );
      const reference = (before + (await cpu(least))) / 2;
      // About 3 when written, which is 2 to 4 s of CPU time.
      expect(pipeline / reference).toBeLessThan(8);
    },
  );

  it('manifest absent: writes a sitemap unless sitemap.xml exists', async () => {
    const dist = await dir(
      files({
        'blog/copy/index.html': correctPage('/blog/copy', {
          canonical: `${ORIGIN}/blog/post`,
        }),
      }),
    );
    const { site } = await withoutManifest(dist, {
      contentLastmod: { '/blog/post': '2026-03-04' },
    });
    const xml = await read(dist, 'sitemap.xml');
    expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual([
      `${ORIGIN}/`,
      `${ORIGIN}/blog`,
      `${ORIGIN}/blog/post`,
    ]);
    // The page's own date comes before that of its content.
    expect(xml).toContain('<lastmod>2026-02-03</lastmod>');
    expect(await exists(dist, 'site-manifest.json')).toBe(false);
    expect(site.byPath.get('/blog/post')?.inSitemap).toBe(true);
    expect(site.byPath.get('/blog/copy')?.inSitemap).toBe(false);

    const own = `<urlset><url><loc>${ORIGIN}/blog</loc></url></urlset>`;
    const kept = await dir(files({ 'sitemap.xml': own }));
    await withoutManifest(kept);
    expect(await read(kept, 'sitemap.xml')).toBe(own);
    const hashes = JSON.parse(await read(kept, 'vite-seo.hashes.json'));
    expect(Object.keys(hashes.pages)).toEqual(['/blog']);
  });

  it('lists a page built as page.html like the others, without a route', async () => {
    const dist = await dir(files({ 'flat.html': bare('/flat') }));
    const { notices } = await run(dist, {
      contentLastmod: { '/flat': '2026-03-04' },
    });
    expect(await read(dist, 'flat.html')).toContain(
      '<link rel="canonical" href="https://example.com/flat">',
    );
    expect(await read(dist, 'sitemap.xml')).toContain(
      '<loc>https://example.com/flat</loc>',
    );
    const hashes = JSON.parse(await read(dist, 'vite-seo.hashes.json'));
    expect(Object.keys(hashes.pages)).toContain('/flat');
    const { routes } = JSON.parse(await read(dist, 'site-manifest.json'));
    expect(routes.map((r: { path: string }) => r.path)).not.toContain('/flat');
    expect(notices).toContain(
      'pages not built as index.html have no route in site-manifest.json: flat.html',
    );
  });

  it('gives pages the site links as page.html that URL', async () => {
    const home = correctPage('/', {
      canonical: '',
      markdown: '',
      body: '<a href="/flat.html">Flat</a>',
    });
    const body = '<a href="/">Home</a>';
    const own = correctPage('/own', {
      canonical: `${ORIGIN}/own.html`,
      body,
    });
    const plain = correctPage('/flat', { canonical: '', markdown: '', body });
    const dist = () =>
      dir({
        'index.html': home,
        'flat.html': plain,
        'own.html': own,
      });
    const all = [`${ORIGIN}/`, `${ORIGIN}/flat.html`, `${ORIGIN}/own.html`];
    const sitemapped = inputs({ '/flat.html': '2026-05-05' });
    for (const start of [
      (d: string) => run(d, {}, sitemapped),
      (d: string) => withoutManifest(d),
    ]) {
      const d = await dist();
      const { report } = await start(d);
      const flat = await read(d, 'flat.html');
      expect(flat).toContain(
        'rel="canonical" href="https://example.com/flat.html"',
      );
      expect(flat).toContain(
        'property="og:url" content="https://example.com/flat.html"',
      );
      expect(flat).toContain('href="/flat.md"');
      expect(await read(d, 'own.html')).toContain('og:url');
      const xml = await read(d, 'sitemap.xml');
      expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual(
        all,
      );
      expect(report?.errors).toBe(0);
    }
    const d = await dist();
    await run(d, {}, sitemapped);
    expect(await read(d, 'sitemap.xml')).toContain('2026-05-05');
  });

  it('links and lists the pages of a site under a base', async () => {
    const page = (path: string) =>
      `<html><head><title>${path}</title></head><body><main><h1>${path}</h1><p><a href="next">Next</a> ${'word '.repeat(200)}</p></main></body></html>`;
    const dist = await dir({
      'index.html': page('/'),
      'café/index.html': page('/café'),
      'café/next/index.html': page('/café/next'),
      'next/index.html': page('/next'),
    });
    await withoutManifest(dist, {}, `${ORIGIN}/repo/`);
    expect(await read(dist, 'café/index.html')).toContain(
      'type="text/markdown" href="/repo/caf%C3%A9.md"',
    );
    expect(await read(dist, 'sitemap.xml')).toContain(
      `<loc>${ORIGIN}/repo/caf%C3%A9</loc>`,
    );
    expect(await read(dist, 'café.md')).toContain(`(${ORIGIN}/repo/next)`);
    expect(await read(dist, 'robots.txt')).toContain(
      `Sitemap: ${ORIGIN}/repo/sitemap.xml`,
    );
  });

  describe('indexnow', () => {
    const key = 'test-key-1234';
    const indexnow = { key };

    it('writes the IndexNow key file', async () => {
      const dist = await dir(files());
      const { written } = await run(dist, { indexnow });
      expect(await read(dist, `${key}.txt`)).toBe(key);
      expect(written).toContain(`${key}.txt`);
    });

    it('is off by default', async () => {
      const dist = await dir(files());
      await run(dist);
      const texts = (await readdir(dist)).filter((f) => f.endsWith('.txt'));
      expect(texts.sort()).toEqual(['llms-full.txt', 'llms.txt', 'robots.txt']);
    });

    it('keeps a key file that is already right', async () => {
      const dist = await dir(files({ [`${key}.txt`]: `${key}\n` }));
      const { written } = await run(dist, { indexnow });
      expect(await read(dist, `${key}.txt`)).toBe(`${key}\n`);
      expect(written).not.toContain(`${key}.txt`);
    });

    it('fails on a foreign file of that name', async () => {
      const dist = await dir(files({ [`${key}.txt`]: 'notes' }));
      const before = await tree(dist);
      await expect(run(dist, { indexnow })).rejects.toThrow(
        `vite-seo: ${key}.txt is already in the build and does not hold the IndexNow key`,
      );
      expect(await tree(dist)).toEqual(before);
      // One that the pipeline itself writes is no better.
      await expect(
        run(await dir(files()), { indexnow: { key: 'llms-full' } }),
      ).rejects.toThrow('llms-full.txt is already in the build');
    });

    it('refuses a wrong key before it writes anything', async () => {
      const dist = await dir(files());
      const before = await tree(dist);
      await expect(
        run(dist, { indexnow: { key: '../abcdefg' } }),
      ).rejects.toThrow('"indexnow.key"');
      expect(await tree(dist)).toEqual(before);
    });
  });

  it('hashes a page.html site by its URLs', async () => {
    const page = (path: string, body: string) =>
      correctPage(path, { canonical: '', markdown: '', body });
    const dist = await dir({
      'index.html': page('/', '<a href="/about.html">About</a>'),
      'about.html': page('/about', '<a href="/">Home</a>'),
    });
    await run(dist);
    const { site, pages } = JSON.parse(
      await read(dist, 'vite-seo.hashes.json'),
    );
    expect(site).toBe(ORIGIN);
    expect(Object.keys(pages)).toEqual(['/', '/about.html']);
  });
});
