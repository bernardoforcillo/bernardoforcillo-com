// Type-checked against the built package (dist/), as a consumer would see it.
import { article, defineSeo } from '@bernardoforcillo/vite-seo';
import type { MetadataRoute, Schema, Thing } from '@bernardoforcillo/vite-seo';
import {
  ALL_RULES,
  checkSite,
  formatJson,
  formatSarif,
  formatText,
  loadSite,
  viteSeo,
} from '@bernardoforcillo/vite-seo/vite';
import type {
  CheckConfig,
  Finding,
  Report,
} from '@bernardoforcillo/vite-seo/vite';

export const post: Schema.Article = { '@type': 'Article', headline: 'x' };
export const thing: Thing = post;
export const sitemap: MetadataRoute.Sitemap = [{ url: '/' }];
export const site = defineSeo({ jsonLd: article({ headline: 'x' }) });
export const plugin = viteSeo({ siteUrl: 'https://example.com' });

// @ts-expect-error the schema.org types are not `any`
export const wrong: Schema.Article = { '@type': 'Nope' };

export const checked = async (): Promise<number> => {
  const site = await loadSite('dist', { origin: 'https://example.com' });
  const config: CheckConfig = { rules: { 'title-missing': 'off' } };
  const report: Report = checkSite(site, ALL_RULES, config);
  const first: Finding | undefined = report.findings[0];
  return (
    formatText(report).length +
    formatJson(report).length +
    formatSarif(report, site).length +
    (first ? 1 : 0)
  );
};
