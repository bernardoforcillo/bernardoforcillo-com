/** What a TanStack Router tree tells the build. Node only. */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AdapterContext, AdapterRoutes } from '../core/adapter';
import { type PrerenderOptions, prerenderRoutes } from './prerender';
import { PrerenderDependencyError, ROUTER, enumerateRoutes } from './routes';

export type TanstackOptions = {
  /**
   * Module (relative to the Vite root, or absolute) exporting `routeTree`.
   * Default `src/routeTree.gen.ts`.
   */
  routeTree?: string;
  /** Markdown from the static routes, rendered in Node. Default `true`. */
  prerender?: boolean | PrerenderOptions;
};

async function loadTree(
  ctx: AdapterContext,
  routeTree: string | undefined,
): Promise<unknown> {
  const file = resolve(ctx.root, routeTree || 'src/routeTree.gen.ts');
  if (!routeTree && !existsSync(file))
    throw new Error(
      `vite-seo: tanstack(): no route tree at ${file}; set "routeTree"`,
    );
  let tree: unknown;
  try {
    tree = (await ctx.load(file)).routeTree;
  } catch (err) {
    throw new Error(
      `vite-seo: cannot load route tree ${file}: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
  if (!tree) throw new Error(`vite-seo: ${file} has no "routeTree" export`);
  return tree;
}

/** The templates, needed by the build only, and the prerendered pages. */
export async function collectRoutes(
  ctx: AdapterContext,
  options: TanstackOptions,
): Promise<AdapterRoutes> {
  const { prerender } = options;
  if (ctx.mode === 'dev' && prerender === false) return {};
  const tree = await loadTree(ctx, options.routeTree);
  const routes: AdapterRoutes =
    ctx.mode === 'build' ? { templates: await enumerateRoutes(tree) } : {};
  if (prerender === false) return routes;
  try {
    const { pages, warnings } = await prerenderRoutes(tree, {
      ...(typeof prerender === 'object' && prerender),
      root: ctx.root,
      siteUrl: ctx.siteUrl,
      load: ctx.load,
    });
    for (const warning of warnings) ctx.warn(warning);
    return { ...routes, pages };
  } catch (err) {
    const optional =
      prerender === undefined &&
      err instanceof PrerenderDependencyError &&
      err.pkg !== ROUTER;
    if (!optional) throw err;
    ctx.warn(
      `${err.message} (prerender skipped; install "${err.pkg}" or set prerender to false)`,
    );
    return routes;
  }
}
