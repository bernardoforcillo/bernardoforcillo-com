// Type-checked against the built package (dist/), as a consumer would see it.
import {
  article,
  defineSeo as rootDefineSeo,
} from '@bernardoforcillo/vite-seo';
import type {
  Metadata,
  MetadataRoute,
  OpenGraph,
  Head as RootHead,
  Schema,
  SeoInput,
  Thing,
  Twitter,
} from '@bernardoforcillo/vite-seo';
import { defineSeo, tanstack } from '@bernardoforcillo/vite-seo/tanstack';
import type { Head } from '@bernardoforcillo/vite-seo/tanstack';
import {
  ALL_RULES,
  checkSite,
  defaultPipelineOptions,
  formatJson,
  formatSarif,
  formatText,
  loadSite,
  readManifestInputs,
  runPipeline,
  viteSeo,
} from '@bernardoforcillo/vite-seo/vite';
import type {
  Adapter,
  CheckConfig,
  ContentOptions,
  Finding,
  ManifestInputs,
  ManifestOptions,
  PipelineInputs,
  PipelineResult,
  PrerenderOptions,
  Report,
  SiteRedirect,
  MetadataRoute as ViteMetadataRoute,
} from '@bernardoforcillo/vite-seo/vite';
import type { Plugin } from 'vite';

export const post: Schema.Article = { '@type': 'Article', headline: 'x' };
export const thing: Thing = post;
export const sitemap: MetadataRoute.Sitemap = [{ url: '/' }];
// `/vite` has its own copy: named there, so that types inferred from its
// options can be written in a declaration file.
export const viteSitemap: ViteMetadataRoute.Sitemap = sitemap;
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
  adapters: [adapter, tanstack({ prerender: false })],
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

// What 0.2 offered compiles until 0.4.
const openGraph: OpenGraph = { siteName: 'Example' };
const twitter: Twitter = { card: 'summary' };
const metadata: Metadata = { title: 'Example', openGraph, twitter };
const input: SeoInput<{ loaderData?: { title: string } }> = ({
  loaderData,
}) => ({ title: loaderData?.title });
const old = rootDefineSeo(metadata);
export const oldHead: RootHead = old.seo(input)({});
// The two are one type.
export const head: Head = oldHead;
export const rootHead: RootHead = site.rootHead();

const redirect: SiteRedirect = { from: '/old', to: '/new' };
const manifest: ManifestOptions = { redirects: [redirect] };
const content: ContentOptions = { dir: 'content' };
const prerender: PrerenderOptions = {
  createRouter: './src/router.tsx',
  strict: true,
};
export const oldPlugin: Plugin = viteSeo({
  routeTree: 'src/routeTree.gen.ts',
  manifest,
  content,
  markdown: { prerender },
});
export const oldInputs = (dist: string): Promise<ManifestInputs> =>
  readManifestInputs(dist);
