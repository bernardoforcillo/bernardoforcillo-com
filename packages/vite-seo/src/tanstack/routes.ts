/**
 * Enumeration of TanStack Router routes, for the prerender and the site manifest.
 *
 * Empirical check of the API (@tanstack/react-router 1.170.x), with
 * `createRouter({ routeTree, history: createMemoryHistory() })`:
 *  - `router.routesByPath` is a `fullPath -> route` map with all the routes
 *    that have a path (index included as "/", dynamic ones like "/posts/$postId");
 *    the root does NOT appear: it is only in `router.routesById["__root__"]`.
 *  - Field chosen for the path: `route.fullPath`.
 *  - `route.options.head`, `route.options.loader`, `route.options.beforeLoad`
 *    are the functions passed to createRoute (undefined if absent).
 *  - `route.parentRoute` walks up the chain to the root (included), from which
 *    the ancestor -> leaf chain is derived.
 */
import type { RouteTemplate } from '../core/adapter';
import type { Head } from '../types';

type MetaEntry = Head['meta'][number];

function metaKey(m: MetaEntry): string {
  if ('title' in m) return 'title';
  if ('name' in m) return `name:${m.name}`;
  if ('property' in m) return `property:${m.property}`;
  if ('http-equiv' in m) return `http-equiv:${m['http-equiv']}`;
  return `raw:${JSON.stringify(m)}`;
}

/** Keeps only the last occurrence of each key, in the order of those last occurrences. */
function keepLast<T>(items: T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (let i = items.length - 1; i >= 0; i--) {
    const k = key(items[i]!);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(items[i]!);
  }
  return out.reverse();
}

/** Merges the heads from the ancestor (first) to the leaf (last). */
export function mergeHeads(heads: Head[]): Head {
  const result: Head = {
    meta: keepLast(
      heads.flatMap((x) => x.meta),
      metaKey,
    ),
    links: keepLast(
      heads.flatMap((x) => x.links),
      (l) => JSON.stringify(l),
    ),
    scripts: keepLast(
      heads.flatMap((x) => x.scripts),
      (s) => JSON.stringify(s),
    ),
  };
  for (const x of heads) if (x.cache !== undefined) result.cache = x.cache;
  return result;
}

/**
 * A route id without its pathless layout segments: TanStack puts them in the id
 * (`/_default/about`) but not in the URL (`/about`). A segment starting with
 * `_` is pathless.
 */
export function stripPathless(routeId: string): string {
  const out = routeId
    .split('/')
    .filter((s) => !s.startsWith('_'))
    .join('/');
  return out === '' ? '/' : out;
}

type AnyRoute = {
  fullPath: string;
  parentRoute?: AnyRoute;
  options: {
    head?: (ctx: unknown) => unknown;
    loader?: unknown;
    beforeLoad?: unknown;
  };
};

export const ROUTER = '@tanstack/react-router';

/** Thrown when a peer dependency cannot be imported: `pkg` says which. */
export class PrerenderDependencyError extends Error {
  constructor(
    readonly pkg: string,
    cause: unknown,
    specifier: string = pkg,
  ) {
    super(
      `vite-seo: ${pkg === ROUTER ? 'tanstack()' : 'prerender'} requires "${specifier}" but it cannot be imported: ${cause instanceof Error ? cause.message : String(cause)}`,
      { cause },
    );
    this.name = 'PrerenderDependencyError';
  }
}

export async function importRouter() {
  try {
    return await import('@tanstack/react-router');
  } catch (err) {
    throw new PrerenderDependencyError(ROUTER, err);
  }
}

/**
 * Enumerates all routes with a path and decides whether each is static, one rule for manifest and
 * prerender: dynamic are `$` in the path, loader/beforeLoad in the chain, or a head that throws.
 */
export async function enumerateRoutes(
  routeTree: unknown,
): Promise<RouteTemplate[]> {
  const { createRouter, createMemoryHistory } = await importRouter();
  const router = createRouter({
    routeTree,
    history: createMemoryHistory(),
  } as never) as unknown as { routesByPath: Record<string, AnyRoute> };

  const out: RouteTemplate[] = [];
  for (const route of Object.values(router.routesByPath)) {
    const path = route.fullPath;
    const chain: AnyRoute[] = [];
    for (let r: AnyRoute | undefined = route; r; r = r.parentRoute)
      chain.unshift(r);

    let dynamic =
      path.includes('$') ||
      chain.some(
        (r) =>
          r.options.loader !== undefined || r.options.beforeLoad !== undefined,
      );

    let head: Head | undefined;
    if (!dynamic) {
      try {
        const heads: Head[] = [];
        for (const r of chain) {
          if (!r.options.head) continue;
          const h = (await r.options.head({
            params: {},
            loaderData: undefined,
          })) as Head | undefined;
          if (h) heads.push(h);
        }
        head = mergeHeads(heads);
      } catch {
        dynamic = true;
      }
    }
    out.push(
      dynamic ? { path, dynamic: true } : { path, dynamic: false, head },
    );
  }
  return out;
}
