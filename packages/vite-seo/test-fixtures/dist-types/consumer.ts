// Type-checked against the built package (dist/), as a consumer would see it.
import { article, defineSeo } from '@bernardoforcillo/vite-seo';
import type { MetadataRoute, Schema, Thing } from '@bernardoforcillo/vite-seo';
import { viteSeo } from '@bernardoforcillo/vite-seo/vite';

export const post: Schema.Article = { '@type': 'Article', headline: 'x' };
export const thing: Thing = post;
export const sitemap: MetadataRoute.Sitemap = [{ url: '/' }];
export const site = defineSeo({ jsonLd: article({ headline: 'x' }) });
export const plugin = viteSeo({ siteUrl: 'https://example.com' });

// @ts-expect-error the schema.org types are not `any`
export const wrong: Schema.Article = { '@type': 'Nope' };
