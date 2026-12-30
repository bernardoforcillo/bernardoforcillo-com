/**
 * This entry in a client bundle: the same names, without the build code that
 * a bundler would otherwise walk to through the import in `tanstack()`.
 */
import type { Adapter } from '../core/adapter';
import type { TanstackOptions } from './adapter';

export { defineSeo } from './seo';
export type * from './index';

export function tanstack(_options?: TanstackOptions): Adapter {
  throw new Error(
    'vite-seo: tanstack() belongs in vite.config, not in the app',
  );
}
