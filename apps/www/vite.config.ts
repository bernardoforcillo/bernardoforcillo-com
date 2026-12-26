import path from 'node:path';
import { viteSeo } from '@bernardoforcillo/vite-seo/vite';
import contentCollections from '@content-collections/vite';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import { createAppConfig } from '@monorepo/vite-config';
import { blogCategoryPages } from './scripts/blog-category-pages.mjs';
import { contentRedirects } from './src/content/redirects.ts';

const root = import.meta.dirname;

/**
 * Last real change of the static pages, for those with no content date of their
 * own: `git log -1 --format=%cs -- apps/www/src/routes/_default.about.tsx`.
 * Update it by hand with those pages; it is never the build date.
 */
const staticLastmod = '2026-12-16';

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
      manifest: {
        trailingSlash: 'never',
        aliasHosts: ['www.bernardoforcillo.com'],
        redirects: () => contentRedirects(path.join(root, 'content')),
        staticLastmod,
        // packages/static-server would serve the .br/.gz sidecars as plain
        // files: enable when Task 2 moves the server to amaro/addons/site.
        precompress: false,
      },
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
