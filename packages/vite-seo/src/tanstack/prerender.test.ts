import { createRootRoute, createRoute } from '@tanstack/react-router';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { edgeAll, edgeOk } from '../../test-fixtures/prerender/edge';
import { okTree, tree } from '../../test-fixtures/prerender/tree';
import { prerenderRoutes } from './prerender';

describe('prerenderRoutes', () => {
  const common = {
    root: process.cwd(),
    siteUrl: 'https://x.it',
    load: async () => ({}),
  };

  it('renders only static routes', async () => {
    const { pages, warnings } = await prerenderRoutes(okTree, common);
    expect(pages.map((p) => p.url).sort()).toEqual([
      '/',
      '/ctx',
      '/docs/guide',
    ]);
    expect(warnings).toEqual([]);
    const text = JSON.stringify(pages);
    expect(text).not.toContain('LOADER-PAGE');
    expect(text).not.toContain('PARAM-PAGE');
  });

  it('fills the entry fields and converts the content', async () => {
    const { pages } = await prerenderRoutes(okTree, common);
    const home = pages.find((p) => p.url === '/')!;
    expect(home).toMatchObject({
      slug: '',
      url: '/',
      title: 'Home Title',
      file: 'prerender:/',
      tags: [],
    });
    expect(home.body).toContain('# Welcome');
    expect(home.body).toContain('Fish & chips');
    expect(home.body).not.toContain('NAVLINK');
    expect(home.body).not.toContain('FOOTER-TEXT');

    const guide = pages.find((p) => p.url === '/docs/guide')!;
    expect(guide.slug).toBe('docs/guide');
    expect(guide.title).toBe('Guide');
    expect(guide.file).toBe('prerender:/docs/guide');
    expect(guide.body).toContain('| Name | Value |');
    expect(guide.body).toContain('if (a < b && c) { x(); }');
    expect(guide.body).toContain('[abs](https://x.it/x)');
    expect(guide.body).toContain('[rel](https://x.it/y)');
    expect(guide.body).toContain('![pic](https://x.it/img/a.png)');
    expect(guide.body).not.toContain('SCRIPT_TEXT');
  });

  it('skips a route that throws with a warning naming the path', async () => {
    const { pages, warnings } = await prerenderRoutes(tree, common);
    expect(pages.map((p) => p.url)).not.toContain('/boom');
    expect(pages.map((p) => p.url)).toContain('/');
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('/boom');
  });

  it('rejects naming the path in strict mode', async () => {
    await expect(
      prerenderRoutes(tree, { ...common, strict: true }),
    ).rejects.toThrow(/\/boom/);
  });

  it('uses the custom createRouter module', async () => {
    const mod = await import('../../test-fixtures/prerender/custom-router');
    const load = vi.fn(async () => mod as unknown as Record<string, unknown>);
    const plain = await prerenderRoutes(okTree, common);
    expect(plain.pages.find((p) => p.url === '/ctx')!.body).toContain(
      'Env: default',
    );
    const { pages, warnings } = await prerenderRoutes(okTree, {
      ...common,
      createRouter: '/src/router.tsx',
      load,
    });
    expect(load).toHaveBeenCalledWith('/src/router.tsx');
    expect(warnings).toEqual([]);
    expect(pages.find((p) => p.url === '/ctx')!.body).toContain('Env: custom');
  });

  it('fails clearly when the createRouter module has no createRouter export', async () => {
    await expect(
      prerenderRoutes(okTree, {
        ...common,
        createRouter: '/r.ts',
        load: async () => ({}),
      }),
    ).rejects.toThrow(/createRouter/);
  });
});

describe('prerenderRoutes edge cases', () => {
  const common = {
    root: process.cwd(),
    siteUrl: 'https://x.it',
    load: async () => ({}),
  };

  it('normalises trailing slashes, dedupes layout+index, ignores header h1 for titles', async () => {
    const { pages, warnings } = await prerenderRoutes(edgeOk, common);
    expect(warnings).toEqual([]);
    expect(pages.map((p) => p.url).sort()).toEqual([
      '/docs',
      '/noh1',
      '/trail',
      '/withh1',
    ]);
    const docs = pages.find((p) => p.url === '/docs')!;
    expect(docs.slug).toBe('docs');
    expect(docs.file).toBe('prerender:/docs');
    expect(docs.body).toContain('DOCS-INDEX');
    expect(pages.find((p) => p.url === '/trail')!.body).toContain('TRAIL-PAGE');
    expect(pages.find((p) => p.url === '/noh1')!.title).toBe(
      'https://x.it/noh1',
    );
    expect(pages.find((p) => p.url === '/withh1')!.title).toBe('Real Title');
    expect(JSON.stringify(pages)).not.toContain('SITE');
  });

  it('warns and skips redirecting and empty routes, naming the path and the reason', async () => {
    const { pages, warnings } = await prerenderRoutes(edgeAll, common);
    expect(pages.map((p) => p.url).sort()).toEqual([
      '/docs',
      '/noh1',
      '/trail',
      '/withh1',
    ]);
    expect(warnings).toHaveLength(2);
    expect(warnings.find((w) => w.includes('"/go"'))).toBeDefined();
    expect(warnings.find((w) => w.includes('"/empty"'))).toMatch(
      /empty output/,
    );
  });

  it('rejects in strict mode naming the path', async () => {
    await expect(
      prerenderRoutes(edgeAll, { ...common, strict: true }),
    ).rejects.toThrow(/\/(go|empty)/);
  });
});

describe('prerenderRoutes without react-dom/server', () => {
  afterEach(() => {
    vi.doUnmock('react-dom/server');
    vi.resetModules();
  });
  it('says so when react-dom/server cannot be imported', async () => {
    vi.resetModules();
    vi.doMock('react-dom/server', () => {
      throw new Error('Cannot find module');
    });
    const { prerenderRoutes: fresh } = await import('./prerender');
    await expect(
      fresh(okTree, { root: process.cwd(), load: async () => ({}) }),
    ).rejects.toThrow(/react-dom\/server/);
  });
});

describe('prerenderRoutes: pathless layouts', () => {
  const page = (text: string) => () => createElement('main', null, text);

  it('matches static routes nested under pathless layouts', async () => {
    const root = createRootRoute();
    const layout = createRoute({ getParentRoute: () => root, id: '_default' });
    const home = createRoute({
      getParentRoute: () => layout,
      path: '/',
      component: page('HOME'),
    });
    const about = createRoute({
      getParentRoute: () => layout,
      path: '/about',
      component: page('ABOUT'),
    });
    const inner = createRoute({ getParentRoute: () => layout, id: '_inner' });
    const deep = createRoute({
      getParentRoute: () => inner,
      path: '/deep/page',
      component: page('DEEP'),
    });
    const tree = root.addChildren([
      layout.addChildren([home, about, inner.addChildren([deep])]),
    ]);

    const { pages, warnings } = await prerenderRoutes(tree, {
      root: process.cwd(),
      load: async () => ({}),
    });

    expect(warnings).toEqual([]);
    expect(pages.map((p) => p.url).sort()).toEqual([
      '/',
      '/about',
      '/deep/page',
    ]);
  });
});
