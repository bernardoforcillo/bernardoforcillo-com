import { viteSeo } from '@bernardoforcillo/vite-seo/vite';
import contentCollections from '@content-collections/vite';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { createAppConfig } from '@monorepo/vite-config';
import { blogCategoryPages } from './scripts/blog-category-pages.mjs';

const root = import.meta.dirname;

export default createAppConfig({
  root,
  sitemapHost: 'https://bernardoforcillo.com',
  // src/sitemap.ts (vite-seo) owns sitemap.xml: it dates each URL from the
  // content it lists. The framework sitemap would overwrite it.
  frameworkSitemap: false,
  pages: [
    // Param routes crawlLinks cannot reach on its own.
    ...blogCategoryPages(root),
    // Prerendered by autoStaticPathsDiscovery, but it must never be indexed.
    { path: '/404', sitemap: { exclude: true } },
    { path: '/wp-admin', sitemap: { exclude: true } },
  ],
  plugins: [
    viteSeo({
      siteUrl: 'https://bernardoforcillo.com',
      content: { dir: 'content' },
    }),
    contentCollections(),
    paraglideVitePlugin({
      project: './project.inlang',
      outdir: './src/i18n/paraglide',
      emitTsDeclarations: true,
      // No url, cookie or preferredLanguage detection: `en` is the only locale
      // and there is no locale routing yet.
      strategy: ['baseLocale'],
    }),
  ],
});
