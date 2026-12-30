import type { Adapter } from '../core/adapter';
import type { TanstackOptions } from './adapter';

export type { TanstackOptions } from './adapter';
/** What `tanstack()` returns, so that its type can be named from here. */
export type { Adapter } from '../core/adapter';
export type { PrerenderOptions } from './prerender';
export { defineSeo } from './seo';
export type { SeoInput } from './seo';
export type { Head, Metadata, OpenGraph, Twitter } from '../types';

/** The adapter of TanStack Router: its route tree and its static pages. */
export function tanstack(options: TanstackOptions = {}): Adapter {
  return {
    name: 'tanstack',
    // On demand, so that this entry needs none of the peer dependencies.
    routes: async (ctx) =>
      (await import('./adapter')).collectRoutes(ctx, options),
  };
}
