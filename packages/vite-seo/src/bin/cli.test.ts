import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { correctPage } from '../check/test-helpers';
import { ALREADY_FINALIZED, defaultPipelineOptions } from '../core/pipeline';
import { INPUTS_FILE } from '../manifest/collect';
import type { ManifestInputs } from '../manifest/collect';
import { run } from './cli';

const fixture = fileURLToPath(
  new URL('../manifest/__fixtures__/dist', import.meta.url),
);

let dist: string;
const messages: string[] = [];
const printed: string[] = [];
const log = (m: string) => messages.push(m);
const print = (text: string) => printed.push(text);

beforeEach(async () => {
  dist = await mkdtemp(join(tmpdir(), 'vite-seo-cli-'));
  messages.length = 0;
  printed.length = 0;
});
afterEach(async () => {
  await rm(dist, { recursive: true, force: true });
});

describe('vite-seo finalize', () => {
  const inputs = (): ManifestInputs => ({
    origin: 'https://example.com',
    options: {
      trailingSlash: 'never',
      aliasHosts: [],
      precompress: true,
      staticLastmod: '2026-01-10',
    },
    templates: [
      { path: '/', dynamic: false },
      { path: '/about', dynamic: false },
      { path: '/private', dynamic: false },
      { path: '/404', dynamic: false },
      { path: '/blog', dynamic: true },
      { path: '/blog/$category/$post', dynamic: true },
      { path: '/u/$id', dynamic: true },
      { path: '/docs/$', dynamic: true },
    ],
    lastmod: {},
    sitemap: {},
    redirects: Array.from({ length: 30 }, (_, i) => ({
      from: `/old-page-number-${i}`,
      to: '/about',
      status: 301,
    })),
  });

  beforeEach(async () => {
    await cp(fixture, dist, { recursive: true });
  });

  /** The build output, with the inputs the plugin leaves in it. */
  async function prepare(pipeline = { check: false as const }) {
    await mkdir(join(dist, '.vite-seo'));
    const options = { ...defaultPipelineOptions(), ...pipeline };
    await writeFile(
      join(dist, INPUTS_FILE),
      JSON.stringify({ ...inputs(), pipeline: options }),
    );
  }

  it('writes the outputs, precompresses them and removes .vite-seo', async () => {
    await prepare();
    expect(await run(['finalize', dist], log)).toBe(0);
    await expect(stat(join(dist, '.vite-seo'))).rejects.toThrow();
    await stat(join(dist, 'site-manifest.json.br'));
    await stat(join(dist, 'assets/app.js.gz'));
  });

  it('reports what it added and what it kept', async () => {
    await prepare();
    await run(['finalize', dist], log);
    const text = messages.join('\n');
    expect(text).toMatch(/added .*graph.* to \/about/);
    expect(text).toMatch(/\d+ addition\(s\) on \d+ page\(s\)/);
    expect(text).toContain('kept blog/dev/first.md already in the build');
  });

  it('finalize exits 1 on check errors', async () => {
    await writeFile(
      join(dist, 'about/index.html'),
      correctPage('/about', { body: '<p><a href="/missing">Gone</a></p>' }),
    );
    await mkdir(join(dist, '.vite-seo'));
    await writeFile(join(dist, INPUTS_FILE), JSON.stringify(inputs()));
    expect(await run(['finalize', dist], log)).toBe(1);
    expect(messages.join('\n')).toContain('error link-broken /about: ');
  });

  it('finalize on a finished build warns and refreshes the compressed files', async () => {
    await prepare();
    expect(await run(['finalize', dist], log)).toBe(0);
    const read = (file: string) => readFile(join(dist, file));
    const manifest = await read('site-manifest.json');
    const sidecar = await read('site-manifest.json.br');
    const text = `console.log(${JSON.stringify('new '.repeat(500))});`;
    await writeFile(join(dist, 'assets/app.js'), text);
    messages.length = 0;

    expect(await run(['finalize', dist], log)).toBe(0);
    expect(messages.join('\n')).toContain(ALREADY_FINALIZED);
    const br = brotliDecompressSync(await read('assets/app.js.br'));
    expect(br.toString()).toBe(text);
    const gz = gunzipSync(await read('assets/app.js.gz'));
    expect(gz.toString()).toBe(text);
    expect(await read('site-manifest.json')).toEqual(manifest);
    expect(await read('site-manifest.json.br')).toEqual(sidecar);
  });

  it('finalize fails when a page was added after the build', async () => {
    await prepare();
    expect(await run(['finalize', dist], log)).toBe(0);
    await mkdir(join(dist, 'late'));
    await writeFile(join(dist, 'late/index.html'), correctPage('/late'));
    messages.length = 0;
    expect(await run(['finalize', dist], log)).toBe(1);
    const text = messages.join('\n');
    expect(text).toContain(ALREADY_FINALIZED);
    expect(text).toContain(
      'vite-seo: late/index.html was added after the build and is not in the manifest',
    );
    expect(text).not.toContain('404');
  });

  it('exits 1 with a clear error without the inputs', async () => {
    expect(await run(['finalize', dist], log)).toBe(1);
    expect(messages.join('\n')).toContain('manifest-inputs.json');
    expect(messages.join('\n')).toContain('pipeline: "cli"');
  });

  it('exits 2 on a wrong command line', async () => {
    expect(await run(['finalize'], log)).toBe(2);
    expect(messages.join('\n')).toContain('vite-seo finalize <dist>');
  });
});

describe('vite-seo check', () => {
  const ORIGIN = ['--origin', 'https://example.com'];
  const NOT_FOUND =
    '<html><head><meta name="robots" content="noindex"></head><body><main>Not found</main></body></html>';

  async function write(files: Record<string, string>) {
    for (const [file, body] of Object.entries(files)) {
      await mkdir(dirname(join(dist, file)), { recursive: true });
      await writeFile(join(dist, file), body);
    }
  }

  /** A home and a post that no rule reports, and a noindexed 404. */
  const clean = (home = correctPage('/')) =>
    write({
      'index.html': home,
      'blog/post/index.html': correctPage('/blog/post'),
      '404.html': NOT_FOUND,
      'index.md': '# Home',
      'blog/post.md': '# Post',
      'cover.png': '',
    });
  const broken = () =>
    clean(correctPage('/', { body: '<p><a href="/missing">Gone</a></p>' }));

  it('check exits 0 on a clean fixture', async () => {
    await clean();
    expect(await run(['check', dist, ...ORIGIN], log, print)).toBe(0);
    expect(printed.join('')).toMatch(/^0 error\(s\), 0 warning\(s\)\n$/);
  });

  it('check exits 1 on an error fixture', async () => {
    await broken();
    expect(await run(['check', dist, ...ORIGIN], log, print)).toBe(1);
    expect(printed.join('')).toContain('error link-broken /: ');
  });

  it('check exits 2 on unknown flag', async () => {
    await clean();
    expect(await run(['check', dist, '--nope', 'x'], log, print)).toBe(2);
    expect(messages.join('\n')).toContain('vite-seo check <dist>');
  });

  it('check exits 2 on a bad value, a missing value or no dist', async () => {
    await clean();
    for (const args of [
      ['check', dist, '--format', 'xml'],
      ['check', dist, '--rule', 'title-missing=fatal'],
      ['check', dist, '--rule', 'no-such-rule=off'],
      ['check', dist, '--origin'],
      ['check'],
      ['check', dist, dist],
    ]) {
      expect(await run(args, log, print)).toBe(2);
    }
  });

  it('check --rule takes the SPA rule', async () => {
    await write({
      'index.html': '<html><body><div id="app"></div></body></html>',
    });
    expect(await run(['check', dist, ...ORIGIN], log, print)).toBe(0);
    expect(printed.join('')).toContain('no-prerendered-pages');
    printed.length = 0;
    const args = [
      'check',
      dist,
      ...ORIGIN,
      '--rule',
      'no-prerendered-pages=off',
    ];
    expect(await run(args, log, print)).toBe(0);
    expect(printed.join('')).not.toContain('no-prerendered-pages');
  });

  it('check exits 2 when the output cannot be written', async () => {
    await clean();
    const out = join(dist, 'missing', 'dir', 'report.sarif');
    expect(
      await run(['check', dist, ...ORIGIN, '--output', out], log, print),
    ).toBe(2);
    expect(messages.join('\n')).toContain('report.sarif');
  });

  it('check exits 2 when the site cannot be loaded', async () => {
    await clean();
    expect(await run(['check', dist], log, print)).toBe(2);
    expect(messages.join('\n')).toContain('--origin');
  });

  it('check --rule title-missing=off silences it', async () => {
    await clean(correctPage('/', { title: '' }));
    expect(await run(['check', dist, ...ORIGIN], log, print)).toBe(0);
    expect(printed.join('')).toContain('title-missing');
    printed.length = 0;
    const args = ['check', dist, ...ORIGIN, '--rule', 'title-missing=off'];
    expect(await run(args, log, print)).toBe(0);
    expect(printed.join('')).not.toContain('title-missing');
  });

  it('check --rule can raise a warning to an error', async () => {
    await clean(correctPage('/', { title: '' }));
    const args = ['check', dist, ...ORIGIN, '--rule', 'title-missing=error'];
    expect(await run(args, log, print)).toBe(1);
  });

  it('check --ignore skips links under a prefix', async () => {
    await clean(correctPage('/', { body: '<p><a href="/api/x">API</a></p>' }));
    expect(await run(['check', dist, ...ORIGIN], log, print)).toBe(1);
    const args = ['check', dist, ...ORIGIN, '--ignore', '/api'];
    expect(await run(args, log, print)).toBe(0);
  });

  it('check --format json prints the report', async () => {
    await broken();
    const args = ['check', dist, ...ORIGIN, '--format', 'json'];
    expect(await run(args, log, print)).toBe(1);
    expect(JSON.parse(printed.join(''))).toMatchObject({ errors: 1 });
  });

  it('check --format sarif --output writes the file', async () => {
    await broken();
    const out = join(dist, 'report.sarif');
    const args = [
      'check',
      dist,
      ...ORIGIN,
      '--format',
      'sarif',
      '--output',
      out,
    ];
    expect(await run(args, log, print)).toBe(1);
    expect(printed).toEqual([]);
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatch(
      /^vite-seo check: 1 error\(s\), \d+ warning\(s\)$/,
    );
    const sarif = JSON.parse(await readFile(out, 'utf8'));
    expect(sarif.version).toBe('2.1.0');
    expect(sarif.runs[0].results[0].ruleId).toBe('link-broken');
  });

  it('check takes the base path from the site URL', async () => {
    await clean();
    const args = ['check', dist, '--origin', 'https://example.com/repo'];
    // Every root link now points outside the base: nothing breaks loading.
    expect(await run(args, log, print)).not.toBe(2);
  });
});
