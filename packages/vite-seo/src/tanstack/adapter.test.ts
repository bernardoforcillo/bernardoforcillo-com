import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { okTree } from '../../test-fixtures/prerender/tree';
import type { AdapterContext } from '../core/adapter';
import { collectRoutes } from './adapter';
import { tanstack } from './index';
import { prerenderRoutes } from './prerender';
import { PrerenderDependencyError } from './routes';

vi.mock('./prerender', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./prerender')>();
  return { ...actual, prerenderRoutes: vi.fn(actual.prerenderRoutes) };
});

const fixtures = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../test-fixtures/plugin',
);

function context(over: Partial<AdapterContext> = {}) {
  const warnings: string[] = [];
  const ctx: AdapterContext = {
    root: join(fixtures, 'default'),
    siteUrl: 'https://example.com',
    mode: 'build',
    load: (id) => import(/* @vite-ignore */ pathToFileURL(id).href),
    warn: (message) => void warnings.push(message),
    ...over,
  };
  return { ctx, warnings };
}

afterEach(() => {
  vi.doUnmock('@tanstack/react-router');
});

describe('tanstack', () => {
  it('tanstack() gives templates and prerendered pages', async () => {
    const adapter = tanstack();
    expect(adapter.name).toBe('tanstack');
    const { templates } = await adapter.routes!(context().ctx);
    expect(templates!.map((t) => t.path).sort()).toEqual([
      '/',
      '/about',
      '/posts/$postId',
    ]);
    const { pages } = await adapter.routes!(
      context({ load: async () => ({ routeTree: okTree }) }).ctx,
    );
    expect(pages!.map((p) => p.slug)).toContain('docs/guide');
  });

  it('prerender: false gives templates only', async () => {
    const routes = await collectRoutes(context().ctx, { prerender: false });
    expect(routes.templates).toHaveLength(3);
    expect(routes.pages ?? []).toEqual([]);

    const load = vi.fn();
    const dev = context({ mode: 'dev', load });
    expect(await collectRoutes(dev.ctx, { prerender: false })).toEqual({});
    expect(load).not.toHaveBeenCalled();
  });

  it('in dev it gives the pages only', async () => {
    const { ctx } = context({
      mode: 'dev',
      load: async () => ({ routeTree: okTree }),
    });
    const routes = await collectRoutes(ctx, {});
    expect(routes.templates).toBeUndefined();
    expect(routes.pages).toHaveLength(3);
  });

  it('names the file when there is no route tree', async () => {
    const { ctx } = context({ root: join(fixtures, 'none') });
    await expect(collectRoutes(ctx, {})).rejects.toThrow(
      /no route tree at .*routeTree\.gen\.ts/,
    );
  });

  it('a missing router is an error, asked for or not', async () => {
    vi.doMock('@tanstack/react-router', () => {
      throw new Error('not installed');
    });
    for (const options of [{}, { prerender: true }]) {
      const { ctx } = context({ load: async () => ({ routeTree: {} }) });
      const failure = collectRoutes(ctx, options);
      await expect(failure).rejects.toThrow(/@tanstack\/react-router/);
      await expect(failure).rejects.toBeInstanceOf(PrerenderDependencyError);
    }
  });

  it('a missing react warns by default and fails when asked for', async () => {
    const missing = () =>
      vi.mocked(prerenderRoutes).mockImplementationOnce(async () => {
        throw new PrerenderDependencyError('react', new Error('not installed'));
      });
    missing();
    const { ctx, warnings } = context();
    const routes = await collectRoutes(ctx, {});
    expect(routes.templates).toHaveLength(3);
    expect(routes.pages ?? []).toEqual([]);
    expect(warnings).toEqual([
      expect.stringContaining(
        '(prerender skipped; install "react" or set prerender to false)',
      ),
    ]);
    for (const prerender of [true, {}]) {
      missing();
      await expect(collectRoutes(ctx, { prerender })).rejects.toThrow(/react/);
    }
  });

  it('reports react-dom (not react-dom/server) as the missing package', () => {
    const error = new PrerenderDependencyError(
      'react-dom',
      new Error('x'),
      'react-dom/server',
    );
    expect(error.pkg).toBe('react-dom');
  });
});
