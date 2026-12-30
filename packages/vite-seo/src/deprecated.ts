/** What moved from the root to `/tanstack`: here until 0.4. */
import { defineSeo as define } from './tanstack/seo';
import type * as seo from './tanstack/seo';
import type * as types from './types';

/** @deprecated Import it from `@bernardoforcillo/vite-seo/tanstack`. */
export type SeoInput<Ctx> = seo.SeoInput<Ctx>;
/** @deprecated Import it from `@bernardoforcillo/vite-seo/tanstack`. */
export type Metadata = types.Metadata;
/** @deprecated Import it from `@bernardoforcillo/vite-seo/tanstack`. */
export type OpenGraph = types.OpenGraph;
/** @deprecated Import it from `@bernardoforcillo/vite-seo/tanstack`. */
export type Twitter = types.Twitter;
/** @deprecated Import it from `@bernardoforcillo/vite-seo/tanstack`. */
export type Head = types.Head;

let warned = false;

/** @deprecated Import it from `@bernardoforcillo/vite-seo/tanstack`. */
export function defineSeo(site: types.Metadata): ReturnType<typeof define> {
  // For who builds the site, not for who visits it.
  if (!warned && typeof document === 'undefined') {
    warned = true;
    console.warn(
      'vite-seo: defineSeo from "@bernardoforcillo/vite-seo" is deprecated and goes away in 0.4: import it from "@bernardoforcillo/vite-seo/tanstack"',
    );
  }
  return define(site);
}
