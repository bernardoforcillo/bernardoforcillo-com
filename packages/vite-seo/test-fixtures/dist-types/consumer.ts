// Type-checked against the built package (dist/), as a consumer would see it.
import { article, defineSeo } from '@bernardoforcillo/vite-seo';
import type { MetadataRoute, Schema, Thing } from '@bernardoforcillo/vite-seo';
import {
  ALL_RULES,
  checkSite,
  defaultPipelineOptions,
  formatJson,
  formatSarif,
  formatText,
  loadSite,
  runPipeline,
  viteSeo,
} from '@bernardoforcillo/vite-seo/vite';
import type {
  Adapter,
  CheckConfig,
  Finding,
  PipelineInputs,
  PipelineResult,
  Report,
} from '@bernardoforcillo/vite-seo/vite';
import type { Plugin } from 'vite';

export const post: Schema.Article = { '@type': 'Article', headline: 'x' };
export const thing: Thing = post;
export const sitemap: MetadataRoute.Sitemap = [{ url: '/' }];
export const site = defineSeo({ jsonLd: article({ headline: 'x' }) });
const adapter: Adapter = {
  name: 'cms',
  collect: async ({ load }) => {
    await load('./src/posts.ts');
    return { lastmod: { '/about': '2026-01-02' } };
  },
};
// One plugin, not an array.
export const plugin: Plugin = viteSeo({
  siteUrl: 'https://example.com',
  site: { name: 'Example', type: 'Person', sameAs: ['https://example.org/me'] },
  adapters: [adapter],
});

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

export const finished = (dist: string): Promise<PipelineResult> => {
  const inputs: PipelineInputs = {
    origin: 'https://example.com',
    options: { ...defaultPipelineOptions(), hashes: false },
  };
  return runPipeline(dist, inputs);
};
