import type { Plugin, UserConfig } from 'vite';

export type PrerenderPage = {
  path: string;
  sitemap?: {
    exclude?: boolean;
    priority?: number;
    changefreq?:
      | 'always'
      | 'hourly'
      | 'daily'
      | 'weekly'
      | 'monthly'
      | 'yearly'
      | 'never';
  };
  prerender?: {
    enabled?: boolean;
    outputPath?: string;
  };
};

export type CreateAppConfigOptions = {
  /** Absolute path to the application root (the folder holding vite.config.ts). */
  root: string;
  /** Required by the sitemap plugin; the build throws without it. */
  sitemapHost: string;
  /**
   * TanStack Start's own sitemap. It is written last, so it overwrites a
   * sitemap.xml the app generates itself, dates every URL with the build day
   * and lists the `#fragment` links crawlLinks followed. Set to `false` when
   * the app owns its sitemap (vite-seo's `src/sitemap.ts`). Default `true`.
   */
  frameworkSitemap?: boolean;
  /** Explicit prerender entries for param routes crawlLinks cannot reach. */
  pages?: PrerenderPage[];
  /**
   * Overrides individual prerender keys. The defaults — `crawlLinks: true` and
   * `failOnError: true` — are the production contract; override them only while
   * an app's route set is incomplete, and remove the override once it is not.
   */
  prerender?: {
    enabled?: boolean;
    crawlLinks?: boolean;
    autoSubfolderIndex?: boolean;
    autoStaticPathsDiscovery?: boolean;
    failOnError?: boolean;
    concurrency?: number;
  };
  /** Extra plugins, inserted before the framework plugins. */
  plugins?: Array<Plugin | Plugin[]>;
};

export declare const buildStartOptions: (
  options: Pick<
    CreateAppConfigOptions,
    'sitemapHost' | 'frameworkSitemap' | 'pages' | 'prerender'
  >,
) => {
  srcDirectory: string;
  pages: PrerenderPage[];
  sitemap: { enabled: boolean; host: string };
  prerender: Required<NonNullable<CreateAppConfigOptions['prerender']>>;
};

export declare const createAppConfig: (
  options: CreateAppConfigOptions,
) => UserConfig;
