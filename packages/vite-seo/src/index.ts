export type * from './manifest/types';
export type * from './types';
export type * as Schema from './schema/index.js';
export type { Thing } from './schema/index.js';
// Named, so that they take precedence over those of './types'.
export { defineSeo } from './deprecated';
export type {
  Head,
  Metadata,
  OpenGraph,
  SeoInput,
  Twitter,
} from './deprecated';
export {
  serializeJsonLd,
  article,
  product,
  faqPage,
  breadcrumbList,
  organization,
  webSite,
} from './jsonld';
