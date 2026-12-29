import {
  createMemoryHistory,
  createRoute,
  createRouter,
} from '@tanstack/react-router';
import { describe, expect, it } from 'vitest';
import { Route } from '~/routes/__root';
import { notFoundHead } from './not-found-head';

// A stand-in home page, so that one URL of this tree does match.
const home = createRoute({ getParentRoute: () => Route, path: '/' });
const routeTree = Route.addChildren([home]);

/** The meta of the root route once the router has resolved `path`. */
const rootMeta = async (path: string) => {
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  await router.load();
  return router.state.matches[0]?.meta ?? [];
};

/**
 * As HeadContent and the browser read it: the last title wins, and
 * `document.title` drops the space TITLE_TEMPLATE starts with.
 */
const titleOf = (meta: ReadonlyArray<object | undefined>) =>
  meta
    .flatMap((m) => (m && 'title' in m ? [String(m.title).trim()] : []))
    .at(-1);

describe('the head of an unknown URL', () => {
  // The prerendered 404 page carries these; hydration must not replace them
  // with the site defaults.
  it('keeps the title and robots of the prerendered 404 page', async () => {
    const meta = await rootMeta('/definitely-not-a-page');

    expect(titleOf(meta)).toBe('Page not found - Bernardo Forcillo');
    expect(meta).toEqual(expect.arrayContaining(notFoundHead().meta ?? []));
  });

  it('leaves a matched URL with the site title and no robots', async () => {
    const meta = await rootMeta('/');

    expect(titleOf(meta)).toBe('Bernardo Forcillo');
    expect(meta.some((m) => m && 'name' in m && m.name === 'robots')).toBe(
      false,
    );
  });
});

// vite-seo reads each route's head with no match while building. A head that
// throws there makes every page "dynamic": no markdown twin is emitted.
describe('the root head at build time', () => {
  it('works without a match', () => {
    const context = { params: {}, loaderData: undefined };

    expect(() => Route.options.head?.(context as never)).not.toThrow();
  });
});
