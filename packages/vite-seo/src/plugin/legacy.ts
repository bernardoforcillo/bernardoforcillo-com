/** The TanStack options of 0.2, until 0.4. */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Adapter } from '../core/adapter';
import { tanstack } from '../tanstack';
import type { ViteSeoOptions } from './index';

export const DEPRECATED =
  'vite-seo: route trees without an adapter are deprecated and stop working in 0.4: use adapters: [tanstack()] from "@bernardoforcillo/vite-seo/tanstack", which takes "routeTree" and "prerender"';
const IGNORED =
  'vite-seo: "routeTree" and "markdown.prerender" are ignored: tanstack() takes its own options';
const NO_EFFECT =
  'vite-seo: "markdown.prerender" has no effect without a route tree: remove it';

/** The adapter the 0.2 options stand for, if any, and what to say of them. */
export function legacyAdapter(
  options: ViteSeoOptions,
  root: string,
): { adapter?: Adapter; warning?: string } {
  const { routeTree, markdown, adapters = [] } = options;
  const prerender = markdown?.prerender;
  if (adapters.some(({ name }) => name === 'tanstack'))
    return routeTree !== undefined || prerender !== undefined
      ? { warning: IGNORED }
      : {};
  if (routeTree || existsSync(resolve(root, 'src/routeTree.gen.ts')))
    return {
      adapter: tanstack({ routeTree, prerender }),
      warning: DEPRECATED,
    };
  return prerender !== undefined ? { warning: NO_EFFECT } : {};
}
