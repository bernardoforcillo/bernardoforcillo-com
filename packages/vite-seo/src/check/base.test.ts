/** A project site under a sub-path, as GitHub Pages serves it. */
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadSite } from '../core/site';
import { ALL_RULES, checkSite } from './run';
import { correctPage } from './test-helpers';

const ORIGIN = 'https://user.github.io';
const URL_BASE = `${ORIGIN}/repo`;

const page = (path: string, body: string, jsonLd?: unknown) =>
  correctPage(path, {
    canonical: `${URL_BASE}${path}`,
    markdown: path === '/' ? '/repo/index.md' : `/repo${path}.md`,
    head: '<script type="module" src="/repo/assets/app.js"></script>',
    body,
    jsonLd,
  }).replace('<a href="/">Example</a>', '<a href="/repo/">Example</a>');

const home = page(
  '/',
  '<a href="/repo/about">About</a> <a href="about">About</a> <a href="/repo">Home</a> ' +
    '<a href="/repo/assets/app.js">JS</a> <a href="/">The user site</a> ' +
    `<a href="${ORIGIN}/other-repo/x">Another project</a>`,
  {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    author: { '@id': `${ORIGIN}/#me` },
  },
);

let dist = '';
beforeAll(async () => {
  dist = await mkdtemp(join(tmpdir(), 'seo-base-'));
  const files = {
    'index.html': home,
    'about/index.html': page('/about', '<a href="./">Here</a>'),
    'index.md': '# Home',
    'about.md': '# About',
    'assets/app.js': '',
    'cover.png': '',
    'sitemap.xml': `<urlset><url><loc>${URL_BASE}/</loc></url><url><loc>${URL_BASE}/about</loc></url></urlset>`,
  };
  for (const [file, content] of Object.entries(files)) {
    await mkdir(dirname(join(dist, file)), { recursive: true });
    await writeFile(join(dist, file), content);
  }
});
afterAll(() => rm(dist, { recursive: true, force: true }));

describe('a site under a base path', () => {
  it('takes the base from the path of the site URL', async () => {
    const site = await loadSite(dist, { origin: `${URL_BASE}/` });
    expect([site.origin, site.base]).toEqual([ORIGIN, '/repo']);
    expect(site.pages.map((p) => [p.path, p.inSitemap])).toEqual([
      ['/', true],
      ['/about', true],
    ]);
    expect(checkSite(site, ALL_RULES).findings).toEqual([]);
  });

  it('still reports a broken link under the base', async () => {
    const site = await loadSite(dist, { origin: URL_BASE });
    site.byPath.get('/')?.links.push({ href: '/repo/gone', text: 'x' });
    expect(checkSite(site, ALL_RULES).findings.map((f) => f.message)).toEqual([
      'broken link to /gone',
    ]);
  });
});
