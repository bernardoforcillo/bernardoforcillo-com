/**
 * Prerender of static TanStack Router routes to markdown.
 *
 * This module imports `turndown`, `linkedom` and (dynamically) `react` /
 * `react-dom/server`: it is reached ONLY from the `./vite` entry, never from `src/index.ts`.
 */
import { htmlToMarkdown } from '../core/markdown';
import type { ContentEntry } from '../types';
import { enumerateRoutes, stripPathless } from './routes';

/**
 * Options for prerendering static routes.
 */
export type PrerenderOptions = {
  /**
   * Module (resolved by `load`) that exports `createRouter()` and returns the app's router,
   * so that real context/providers are available. It MUST use the memory history (the router is moved
   * with `router.history.replace(path)` in Node: a browser history does not work).
   */
  createRouter?: string;
  /** If true, the first route that fails rejects the promise instead of producing a warning. */
  strict?: boolean;
};

/** Thrown when `react` / `react-dom/server` cannot be imported, so the plugin can degrade when prerender is only on by default. */
export class PrerenderDependencyError extends Error {
  constructor(
    readonly pkg: string,
    cause: unknown,
    specifier: string = pkg,
  ) {
    super(
      `vite-seo: prerender requires "${specifier}" but it cannot be imported: ${cause instanceof Error ? cause.message : String(cause)}`,
      { cause },
    );
    this.name = 'PrerenderDependencyError';
  }
}

type RouterLike = {
  load(): Promise<unknown>;
  history: { replace(path: string): void };
  state?: {
    statusCode?: number;
    location?: { pathname?: string };
    matches?: { status?: string; error?: unknown; routeId?: string }[];
  };
};

export async function prerenderRoutes(
  routeTree: unknown,
  options: PrerenderOptions & {
    root: string;
    siteUrl?: string;
    load: (id: string) => Promise<Record<string, unknown>>;
  },
): Promise<{ pages: ContentEntry[]; warnings: string[] }> {
  let createElement: (type: unknown, props: unknown) => unknown;
  let renderToString: (element: unknown) => string;
  let RouterProvider: unknown;
  let createMemoryHistory: (opts: { initialEntries: string[] }) => unknown;
  let createRouter: (opts: unknown) => RouterLike;
  try {
    const react = await import('react');
    createElement = react.createElement as never;
  } catch (err) {
    throw new PrerenderDependencyError('react', err);
  }
  try {
    renderToString = (await import('react-dom/server')).renderToString as never;
  } catch (err) {
    throw new PrerenderDependencyError('react-dom', err, 'react-dom/server');
  }
  {
    const tsr = await import('@tanstack/react-router');
    RouterProvider = tsr.RouterProvider;
    createMemoryHistory = tsr.createMemoryHistory as never;
    createRouter = tsr.createRouter as never;
  }

  let customFactory: (() => RouterLike | Promise<RouterLike>) | undefined;
  if (options.createRouter) {
    const mod = await options.load(options.createRouter);
    if (typeof mod.createRouter !== 'function') {
      throw new Error(
        `vite-seo: "${options.createRouter}" must export a function named "createRouter"`,
      );
    }
    customFactory = mod.createRouter as () => RouterLike;
  }

  const pages: ContentEntry[] = [];
  const warnings: string[] = [];

  const seen = new Set<string>();
  for (const route of await enumerateRoutes(routeTree)) {
    if (route.dynamic) continue;
    // the fullPath of a nested index or of an explicit path is "/docs/": it opens as "/docs".
    const path = normalizePath(route.path);
    if (seen.has(path)) continue; // layout "/docs" + index "/docs/" render the same page
    seen.add(path);
    try {
      let router: RouterLike;
      if (customFactory) {
        router = await customFactory();
        // The router is not mounted: the history is moved and `load()` re-reads the location.
        router.history.replace(path);
      } else {
        router = createRouter({
          routeTree,
          history: createMemoryHistory({ initialEntries: [path] }),
        } as never);
      }
      await router.load();
      const matches = router.state?.matches ?? [];
      const failed = matches.find((m) => m.status === 'error');
      if (failed)
        throw failed.error instanceof Error
          ? failed.error
          : new Error(String(failed.error ?? 'route error'));
      if (router.state?.statusCode === 404) throw new Error('route not found');
      if (matches.length === 0) throw new Error('no route matched');
      const deepest = matches[matches.length - 1]!;
      // The raw id is also accepted, for a literal URL segment starting with `_`.
      if (
        deepest.routeId !== undefined &&
        normalizePath(deepest.routeId) !== path &&
        normalizePath(stripPathless(deepest.routeId)) !== path
      ) {
        throw new Error(`matched route "${deepest.routeId}" instead`);
      }
      const finalPath = router.state?.location?.pathname;
      if (finalPath !== undefined && normalizePath(finalPath) !== path) {
        throw new Error(`redirected to "${finalPath}"`);
      }

      const html = renderToString(createElement(RouterProvider, { router }));
      // React does not throw: on a render error it emits a `<!--$!-->` marker + <template data-msg>
      // and leaves the rest of the document. Such a page would be incomplete: it must be treated as an error.
      if (html.includes('<!--$!-->')) {
        const detail = /data-msg="([^"]*)"/
          .exec(html)?.[1]
          ?.replace(/&quot;/g, '"')
          .replace(/&amp;/g, '&')
          .trim();
        throw new Error(
          detail
            ? `render error (${detail.split(/\r?\n/).pop()})`
            : 'render error',
        );
      }
      const routeUrl = options.siteUrl
        ? new URL(path, options.siteUrl).href
        : path;
      const { title: h1Title, markdown } = htmlToMarkdown(html, {
        url: routeUrl,
        siteUrl: options.siteUrl,
      });
      if (markdown.trim() === '')
        throw new Error('empty output (client-only content?)');
      const headTitle = route.head?.meta.find(
        (m): m is { title: string } => 'title' in m,
      )?.title;
      pages.push({
        slug: path.replace(/^\/+|\/+$/g, ''),
        url: path,
        title: headTitle || h1Title || routeUrl,
        tags: [],
        body: markdown,
        file: `prerender:${path}`,
      });
    } catch (err) {
      const message = `vite-seo: prerender of "${path}" failed: ${msg(err)}`;
      if (options.strict) throw new Error(message, { cause: err });
      warnings.push(message);
    }
  }
  return { pages, warnings };
}

function normalizePath(p: string): string {
  return p.length > 1 ? p.replace(/\/+$/, '') || '/' : p;
}

function msg(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
