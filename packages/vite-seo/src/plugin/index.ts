import { existsSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { createServer } from 'vite';
import type { Plugin, ResolvedConfig, ViteDevServer } from 'vite';
import { formatText } from '../check/format';
import type { CheckConfig } from '../check/types';
import { formatAdded } from '../complete';
import type { CompleteKind, SiteIdentity } from '../complete/types';
import type {
  Adapter,
  AdapterContext,
  AdapterRoutes,
  RouteTemplate,
} from '../core/adapter';
import { atomToXml, jsonFeedToJson, rssToXml } from '../core/feed';
import { llmsFullToTxt, llmsToTxt, markdownForEntry } from '../core/llms';
import {
  type PipelineInputs,
  type PipelineOptions,
  defaultPipelineOptions,
  runPipeline,
} from '../core/pipeline';
import { manifestToJson, robotsToTxt, sitemapToXml } from '../core/serialize';
import { HASHES_FILE } from '../generate/hashes';
import type { RobotsSwitches } from '../generate/robots';
import { checkKey } from '../indexnow/key';
import {
  INPUTS_FILE,
  collectManifestInputs,
  manifestSkipReason,
} from '../manifest/collect';
import type { ManifestInputs, ManifestOptions } from '../manifest/collect';
import { MANIFEST_FILE } from '../manifest/finalize';
import { decode } from '../manifest/hosts';
import { normalizePath } from '../manifest/path';
import type { PrerenderOptions as Prerender } from '../tanstack/prerender';
import type { ContentEntry, ConventionContext, MetadataRoute } from '../types';
import { contentAdapterData, mergeAdapters } from './adapters';
import { loadContent } from './content';
import type { ContentOptions } from './content';
import { legacyAdapter } from './legacy';

export { defaultPipelineOptions, runPipeline } from '../core/pipeline';
export type {
  PipelineInputs,
  PipelineOptions,
  PipelineResult,
} from '../core/pipeline';
export type {
  Adapter,
  AdapterContext,
  AdapterData,
  AdapterRoutes,
  MarkdownSource,
  RouteTemplate,
} from '../core/adapter';
export type { CompleteKind, SiteIdentity } from '../complete/types';
export type { RobotsSwitches } from '../generate/robots';
export { loadSite } from '../core/site';
export type { Site, SitePage } from '../core/site';
export { formatJson, formatSarif, formatText } from '../check/format';
export { ALL_RULES, checkSite } from '../check/run';
export type {
  CheckConfig,
  Finding,
  Report,
  Rule,
  Severity,
} from '../check/types';
export { readManifestInputs } from '../manifest/collect';
export type { ManifestInputs, ManifestOptions } from '../manifest/collect';
export type { SiteRedirect } from '../manifest/types';
export type { ContentOptions } from './content';
export type { MetadataRoute } from '../types';
/** @deprecated Import it from `@bernardoforcillo/vite-seo/tanstack`. */
export type PrerenderOptions = Prerender;

export interface ViteSeoOptions {
  /** Directory (relative to the Vite root) holding sitemap/robots/manifest/feed/llms files. Default `src`. */
  dir?: string;
  /** Absolute site URL, used to auto-link the sitemap from robots.txt and to absolutise feed/llms URLs. */
  siteUrl?: string;
  /**
   * Module (relative to the Vite root, or absolute) exporting `routeTree`.
   * Default `src/routeTree.gen.ts` if it exists, otherwise no routes.
   * @deprecated Use `adapters: [tanstack({ routeTree })]`.
   */
  routeTree?: string;
  /**
   * `site-manifest.json` and the sitemap made with it (needs `siteUrl`). With
   * `false`, `sitemap.xml` is what `sitemap.ts` returns, if it exists.
   */
  manifest?: false | ManifestOptions;
  /** Folder of markdown files (frontmatter + body): entries for feed, llms.txt and per-page `.md`. */
  content?: ContentOptions;
  /** Where the markdown copies of the pages come from. */
  markdown?: {
    /**
     * Markdown from prerendered static routes (on by default when a route tree exists).
     * @deprecated Use `adapters: [tanstack({ prerender })]`.
     */
    prerender?: boolean | Prerender;
    /** Convert the HTML of the pages with no better source. Default `true`. */
    fromHtml?: boolean;
  };
  /** Who the site is, for the JSON-LD and `og:site_name` of its pages. */
  site?: SiteIdentity;
  /** The crawlers a generated `robots.txt` allows. Default: all of them. */
  robots?: false | Partial<RobotsSwitches>;
  /** `exclude`: path prefixes to leave out of `llms.txt` and `llms-full.txt`. */
  llms?: false | { exclude?: string[] };
  /** What may be added to pages that lack it. Default: every kind. */
  complete?: false | Partial<Record<CompleteKind, boolean>>;
  /** The check at the end of the build, which fails it on errors. */
  check?: false | CheckConfig;
  /** Write `vite-seo.hashes.json`. Default `true`. */
  hashes?: boolean;
  /**
   * Write the key file of IndexNow, `<key>.txt`, for `vite-seo indexnow`. The
   * key is yours to choose and public. Needs `hashes`.
   */
  indexnow?: { key: string };
  /** Sources of routes, pages, markdown and dates the built HTML does not hold. */
  adapters?: Adapter[];
  /** 'build' (default): the plugin runs the pipeline. 'cli': `vite-seo finalize` does. */
  pipeline?: 'build' | 'cli';
}

type Loader = Pick<ViteDevServer, 'ssrLoadModule'>;
type Kind = 'sitemap' | 'robots' | 'manifest' | 'feed' | 'llms';
type FeedFormat = 'rss' | 'atom' | 'json';
type Output = { type: string; body: string };
type Generated = {
  files: Map<string, Output>;
  /** Present when a feed was emitted. */
  feed?: { title: string; formats: FeedFormat[] };
  /** What `sitemap.ts` returned. */
  sitemap?: MetadataRoute.Sitemap;
  /** What `llms.ts` returned. */
  llms?: MetadataRoute.Llms;
  /** The `.md` files, by name, with the path of their page. */
  markdown: Map<string, { path: string; body: string }>;
};

/** How long a degraded dev context (an adapter failed) is reused before retrying. */
const DEGRADED_TTL_MS = 10_000;
const EXTENSIONS = ['.ts', '.js'];
const MANIFEST_PATH = '/manifest.webmanifest';
const MD_TYPE = 'text/markdown; charset=utf-8';
const TEXT_TYPE = 'text/plain; charset=utf-8';
const FEED_FILES: Record<
  FeedFormat,
  { file: string; type: string; mime: string }
> = {
  rss: {
    file: 'feed.xml',
    type: 'application/rss+xml; charset=utf-8',
    mime: 'application/rss+xml',
  },
  atom: {
    file: 'atom.xml',
    type: 'application/atom+xml; charset=utf-8',
    mime: 'application/atom+xml',
  },
  json: {
    file: 'feed.json',
    type: 'application/feed+json; charset=utf-8',
    mime: 'application/feed+json',
  },
};
/** Fixed output names a content `.md` may never overwrite. */
const RESERVED = new Set([
  'feed.xml',
  'atom.xml',
  'feed.json',
  'llms.txt',
  'llms-full.txt',
  'sitemap.xml',
  'robots.txt',
  'manifest.webmanifest',
]);
const SERVED_AT_ROOT = new Set([
  'sitemap.xml',
  'robots.txt',
  'manifest.webmanifest',
  'feed.xml',
  'atom.xml',
  'feed.json',
  'llms.txt',
  'llms-full.txt',
]);

/** Output file of an entry: `/` -> index.md, `index.md` sources -> `<url>/index.md`, otherwise `<url>.md`. */
function markdownFileName(entry: ContentEntry): string {
  if (entry.url === '/') return 'index.md';
  const stem = entry.url.replace(/^\/+/, '');
  const fromIndexFile =
    !entry.file.startsWith('prerender:') && basename(entry.file) === 'index.md';
  return fromIndexFile ? `${stem}/index.md` : `${stem}.md`;
}

async function resolveDefault<T>(
  loader: Loader,
  file: string,
  ctx: ConventionContext,
): Promise<T> {
  const mod = await loader.ssrLoadModule(file);
  const def = mod.default;
  return (typeof def === 'function' ? await def(ctx) : def) as T;
}

/** The options of the pipeline that the build itself does not have to find. */
function pipelineOptions(options: ViteSeoOptions): PipelineOptions {
  const defaults = defaultPipelineOptions();
  const { site, robots, llms, complete, check } = options;
  const over = <T extends object>(
    value: false | Partial<T> | undefined,
    by: T,
  ) => (value === false ? (false as const) : { ...by, ...value });
  return {
    ...defaults,
    ...(site && { site }),
    robots: over(robots, defaults.robots as RobotsSwitches),
    ...(robots && { robotsSet: true }),
    llms: llms === false ? false : { exclude: llms?.exclude ?? [] },
    markdown: { fromHtml: options.markdown?.fromHtml ?? true, sources: [] },
    complete: over(
      complete,
      defaults.complete as Record<CompleteKind, boolean>,
    ),
    check: check ?? defaults.check,
    hashes: options.hashes ?? true,
    ...(options.indexnow && { indexnow: { key: options.indexnow.key } }),
  };
}

/**
 * The path the pages are served under, as "/repo", from Vite's `base`; "" at
 * the root. A relative base, or one on another host, is that of the assets.
 */
function siteBase(base: string, siteUrl: string | undefined): string {
  if (!/^(\/|https?:)/.test(base)) return '';
  const own = siteUrl && URL.canParse(siteUrl) ? siteUrl : 'http://localhost';
  const url = new URL(base, own);
  return url.origin === new URL(own).origin
    ? decode(url.pathname).replace(/\/+$/, '')
    : '';
}

/** Fails when `dist` still holds what the pipeline wrote in an earlier build. */
function refuseEarlierOutput(dist: string): void {
  const file = [MANIFEST_FILE, HASHES_FILE].find((name) =>
    existsSync(join(dist, name)),
  );
  if (file)
    throw new Error(
      `vite-seo: ${dist} holds ${file} of an earlier build, whose files would be taken for yours: set build.emptyOutDir: true (Vite does not empty an outDir outside its root by itself), or delete the folder before the build`,
    );
}

export function viteSeo(options: ViteSeoOptions = {}): Plugin {
  if (options.pipeline === 'cli' && options.manifest === false)
    throw new Error(
      'vite-seo: pipeline: "cli" does not work with manifest: false: "vite-seo finalize" reads its options from the manifest inputs. Remove one of the two',
    );
  if (options.indexnow) {
    checkKey(options.indexnow.key);
    if (options.hashes === false)
      throw new Error('vite-seo: "indexnow" needs "hashes"');
  }
  const dirOption = options.dir ?? 'src';
  let root = process.cwd();
  // The build-time loader runs with configFile:false, so it must inherit the app's aliases
  // (e.g. `~/`) and defines or convention files and route modules that use them fail to load.
  let alias: ResolvedConfig['resolve']['alias'] = [];
  let define: ResolvedConfig['define'] = {};
  let seoDir = resolve(root, dirOption);
  let base = '';

  const find = (kind: Kind): string | undefined =>
    EXTENSIONS.map((ext) => resolve(seoDir, kind + ext)).find((f) =>
      existsSync(f),
    );

  const loadModule = (loader: Loader, id: string) =>
    loader.ssrLoadModule(
      id.startsWith('.') || id.startsWith('/') ? resolve(root, id) : id,
    );

  type Context = {
    content: ContentEntry[];
    pages: ContentEntry[];
    templates: RouteTemplate[];
    /** Dev only: failures of adapters, which then add no pages; such a context is not cached. */
    degraded: string[];
  };

  const msgOf = (err: unknown) =>
    err instanceof Error ? err.message : String(err);

  /** The user's adapters, after the one the options of 0.2 stand for. */
  function resolveAdapters(): Adapter[] {
    // Not in `configResolved`: the first build may write the route tree.
    const { adapter, warning } = legacyAdapter(options, root);
    if (warning) logger?.warnOnce(warning);
    return [...(adapter ? [adapter] : []), ...(options.adapters ?? [])];
  }

  const adapterContext = (
    loader: Loader,
    mode: 'build' | 'dev',
    warn: (message: string) => void,
  ): AdapterContext => ({
    root,
    siteUrl: options.siteUrl,
    load: (id) => loadModule(loader, id),
    mode,
    warn,
  });

  /** The expensive part: content + routes and pages of the adapters. Build fails on errors; dev degrades. */
  async function loadContext(
    loader: Loader,
    adapters: Adapter[],
    mode: 'build' | 'dev',
    warn: (message: string) => void,
  ): Promise<Context> {
    const degraded: string[] = [];
    // Content is read once, before the convention files, and only when the option is set.
    const content = options.content
      ? await loadContent(options.content, root)
      : [];

    const ctx = adapterContext(loader, mode, warn);
    const covered = new Set(content.map((e) => e.url));
    const pages = new Map<string, ContentEntry>();
    const templates = new Map<string, RouteTemplate>();
    for (const adapter of adapters) {
      let routes: AdapterRoutes | undefined;
      try {
        routes = await adapter.routes?.(ctx);
      } catch (err) {
        if (mode === 'build') throw err;
        degraded.push(msgOf(err));
      }
      for (const page of routes?.pages ?? []) {
        // As the URLs of the content: "/about/" would name a file "about/.md".
        const url = normalizePath(page.url);
        if (!covered.has(url) && !pages.has(url))
          pages.set(url, { ...page, url });
      }
      for (const template of routes?.templates ?? [])
        if (!templates.has(template.path))
          templates.set(template.path, template);
    }
    return {
      content,
      pages: [...pages.values()],
      templates: [...templates.values()],
      degraded,
    };
  }

  /** Cheap part: runs the convention files against the context. `want` limits what is produced. */
  async function produce(
    loader: Loader,
    context: Context,
    want?: Set<string>,
  ): Promise<Generated> {
    const { content, pages } = context;
    const wants = (k: string) => !want || want.has(k);
    const out = new Map<string, Output>();
    const origins = new Map<string, string>();
    const add = (name: string, output: Output, origin: string) => {
      const prior = origins.get(name);
      if (
        prior !== undefined ||
        (RESERVED.has(name) && origin.startsWith('entry:'))
      ) {
        throw new Error(
          `vite-seo: "${name}" from ${origin.replace(/^entry:/, '')} collides with ${prior?.replace(/^entry:/, '') ?? 'a generated output'}`,
        );
      }
      origins.set(name, origin);
      out.set(name, output);
    };

    const ctx: ConventionContext = { content, pages };
    if (options.siteUrl !== undefined) ctx.siteUrl = options.siteUrl;

    const sitemapFile = find('sitemap');
    const robotsFile = find('robots');
    const manifestFile = find('manifest');
    const feedFile = find('feed');
    const llmsFile = find('llms');

    let sitemap: MetadataRoute.Sitemap | undefined;
    if (sitemapFile && wants('sitemap')) {
      sitemap = await resolveDefault<MetadataRoute.Sitemap>(
        loader,
        sitemapFile,
        ctx,
      );
      add(
        'sitemap.xml',
        { type: 'application/xml', body: sitemapToXml(sitemap) },
        'sitemap',
      );
    }
    if (robotsFile && wants('robots')) {
      const robots = await resolveDefault<MetadataRoute.Robots>(
        loader,
        robotsFile,
        ctx,
      );
      let body = robotsToTxt(robots);
      if (sitemapFile && !robots.sitemap && options.siteUrl) {
        body = `${body.replace(/\n+$/, '')}\nSitemap: ${options.siteUrl.replace(/\/+$/, '')}${encodeURI(base)}/sitemap.xml\n`;
      }
      add('robots.txt', { type: 'text/plain', body }, 'robots');
    }
    if (manifestFile && wants('manifest')) {
      const manifest = await resolveDefault<MetadataRoute.Manifest>(
        loader,
        manifestFile,
        ctx,
      );
      add(
        'manifest.webmanifest',
        { type: 'application/manifest+json', body: manifestToJson(manifest) },
        'manifest',
      );
    }

    let feedInfo: Generated['feed'];
    if (feedFile && wants('feed')) {
      const feed = await resolveDefault<MetadataRoute.Feed>(
        loader,
        feedFile,
        ctx,
      );
      const formats = [...new Set<FeedFormat>(feed.formats ?? ['rss'])];
      for (const format of formats) {
        const body =
          format === 'rss'
            ? rssToXml(feed, options.siteUrl)
            : format === 'atom'
              ? atomToXml(feed, options.siteUrl)
              : jsonFeedToJson(feed, options.siteUrl);
        add(
          FEED_FILES[format].file,
          { type: FEED_FILES[format].type, body },
          'feed',
        );
      }
      feedInfo = { title: feed.title, formats };
    }

    const all = [...content, ...pages];
    let llms: MetadataRoute.Llms | undefined;
    if (llmsFile && wants('llms')) {
      llms = await resolveDefault<MetadataRoute.Llms>(loader, llmsFile, ctx);
      add(
        'llms.txt',
        { type: TEXT_TYPE, body: llmsToTxt(llms, options.siteUrl) },
        'llms',
      );
      if (all.length > 0) {
        add(
          'llms-full.txt',
          { type: TEXT_TYPE, body: llmsFullToTxt(all, options.siteUrl) },
          'llms',
        );
      }
    }

    const markdown: Generated['markdown'] = new Map();
    for (const entry of wants('md') ? all : []) {
      const file = markdownFileName(entry);
      const body = markdownForEntry(entry);
      add(file, { type: MD_TYPE, body }, `entry:${entry.file}`);
      markdown.set(file, { path: entry.url, body });
    }

    return {
      files: out,
      feed: feedInfo,
      sitemap,
      llms,
      markdown,
    };
  }

  let devServer: ViteDevServer | undefined;
  let devCache: Promise<Context> | undefined;
  /** Set when the cached context is degraded; it is reused until DEGRADED_TTL_MS has passed. */
  let degradedAt: number | undefined;
  const loggedDev = new Set<string>();
  /** Result of the build run, read by transformIndexHtml (our generateBundle runs before Vite's HTML one). */
  let built: Generated | undefined;
  let manifestInputs: ManifestInputs | undefined;
  let logger: ResolvedConfig['logger'] | undefined;
  const state: {
    /** Whether the `buildApp` hooks are running, ours last. */
    app: boolean;
    /** What to run the pipeline on, once the bundle is written. */
    prepared?: { dist: string; inputs: PipelineInputs };
    /** The same, for when all pages are on disk. */
    pending?: { dist: string; inputs: PipelineInputs };
  } = { app: false };

  async function runPending(): Promise<void> {
    const { pending } = state;
    if (!pending) return;
    state.pending = undefined;
    const { report, added, notices } = await runPipeline(
      pending.dist,
      pending.inputs,
    );
    logger?.info(formatAdded(added));
    for (const notice of notices) logger?.info(`vite-seo: ${notice}`);
    if (report?.findings.length)
      logger?.[report.errors > 0 ? 'error' : 'warn'](formatText(report));
    if (report && report.errors > 0)
      throw new Error(
        `vite-seo check: ${report.errors} error(s); see the report above`,
      );
  }

  /**
   * Frameworks such as TanStack Start write their pages in a post-order
   * `buildApp` hook of an `enforce: 'post'` plugin. Hooks of one order run in
   * the order of the plugins, so only the last of them runs after every page.
   */
  const pipelinePlugin: Plugin = {
    name: 'vite-seo:pipeline',
    buildApp: {
      order: 'post',
      async handler() {
        // Without a `builder.buildApp`, as in a plain `vite build`, Vite builds
        // only now, after the last hook: that is left to `closeBundle`.
        state.app = false;
        await runPending();
      },
    },
    // Other plugins may write pages in this hook. Vite 6 and 7 run it in
    // parallel, but for those that ask to come after all others.
    closeBundle: {
      order: 'post',
      sequential: true,
      async handler(error) {
        const client =
          (this.environment?.config.consumer ?? 'client') === 'client';
        if (client && !error && !state.app) await runPending();
      },
    },
  };

  /** The options with what the build found, for the pipeline. */
  async function collectPipeline(
    adapters: Adapter[],
    ctx: AdapterContext,
    context: Context,
    generated: Generated,
  ): Promise<PipelineOptions> {
    const collected = [
      {
        name: 'content',
        data: contentAdapterData(generated.markdown, [
          ...context.content,
          ...context.pages,
        ]),
      },
    ];
    for (const adapter of adapters)
      if (adapter.collect)
        collected.push({
          name: adapter.name,
          data: await adapter.collect(ctx),
        });
    const { sources, lastmod } = mergeAdapters(collected);
    const own = pipelineOptions(options);
    return {
      ...own,
      llms: own.llms && {
        ...own.llms,
        ...(generated.llms && { source: generated.llms }),
      },
      markdown: { ...own.markdown, sources },
      contentLastmod: lastmod,
    };
  }

  const logDev = (message: string) => {
    if (loggedDev.has(message)) return;
    loggedDev.add(message);
    devServer?.config.logger.warn(`[vite-seo] ${message}`);
  };

  /** Dev cache holds only the expensive context; a degraded one is retried on the next request. */
  const devContext = (): Promise<Context> => {
    if (devCache) {
      if (degradedAt === undefined || Date.now() - degradedAt < DEGRADED_TTL_MS)
        return devCache;
      devCache = undefined;
      degradedAt = undefined;
    }
    const pending = loadContext(
      devServer!,
      resolveAdapters(),
      'dev',
      logDev,
    ).then((ctx) => {
      for (const w of ctx.degraded) logDev(w);
      if (ctx.degraded.length > 0) {
        if (devCache === pending) degradedAt = Date.now();
      } else {
        degradedAt = undefined;
        loggedDev.clear();
      }
      return ctx;
    });
    devCache = pending;
    degradedAt = undefined;
    pending.catch(() => {
      if (devCache === pending) devCache = undefined;
    });
    return pending;
  };

  const devKind = (name: string): string | undefined => {
    if (name === 'sitemap.xml') return 'sitemap';
    if (name === 'robots.txt') return 'robots';
    if (name === 'manifest.webmanifest') return 'manifest';
    if (name === 'feed.xml' || name === 'atom.xml' || name === 'feed.json')
      return 'feed';
    if (name === 'llms.txt' || name === 'llms-full.txt') return 'llms';
    if (name.endsWith('.md')) return 'md';
    return undefined;
  };

  return {
    name: 'vite-seo',
    // One object for all environments: what the client build leaves in `state`
    // is for the pipeline plugin, which only runs in the config of the builder.
    sharedDuringBuild: true,
    /** For other plugins; the finalize step reads the written file instead. */
    api: { manifestInputs: () => manifestInputs },
    configResolved(config) {
      root = config.root;
      alias = config.resolve.alias;
      define = config.define;
      base = siteBase(config.base, options.siteUrl);
      seoDir = resolve(root, dirOption);
      logger = config.logger;
      // Here the order of the plugins is final, but not yet used by the hooks.
      const plugins = config.plugins as Plugin[];
      if (config.command === 'build' && !plugins.includes(pipelinePlugin))
        plugins.push(pipelinePlugin);
    },
    configureServer(server) {
      devServer = server;
      devCache = undefined;
      degradedAt = undefined;
      loggedDev.clear();
      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? '';
        // Vite module requests (`/src/notes.md?raw`) are none of our business.
        if (url.includes('?')) return next();
        const name = url.replace(/^\//, '');
        const kind = devKind(name);
        if (!kind) return next();
        try {
          const generated = await produce(
            server,
            await devContext(),
            new Set([kind]),
          );
          const file = generated.files.get(name);
          if (!file) return next();
          res.statusCode = 200;
          res.setHeader('Content-Type', file.type);
          res.end(file.body);
        } catch (err) {
          if (kind === 'md') {
            logDev(msgOf(err));
            return next();
          }
          next(err);
        }
      });
    },
    async transformIndexHtml() {
      const tags: {
        tag: string;
        attrs: Record<string, string>;
        injectTo: 'head';
      }[] = [];
      if (find('manifest')) {
        tags.push({
          tag: 'link',
          attrs: { rel: 'manifest', href: MANIFEST_PATH },
          injectTo: 'head',
        });
      }
      let feed = built?.feed;
      if (!built && devServer && find('feed')) {
        try {
          feed = (
            await produce(devServer, await devContext(), new Set(['feed']))
          ).feed;
        } catch {
          feed = undefined;
        }
      }
      if (feed) {
        for (const format of feed.formats) {
          const { mime, file } = FEED_FILES[format];
          tags.push({
            tag: 'link',
            attrs: {
              rel: 'alternate',
              type: mime,
              title: feed.title,
              href: `/${file}`,
            },
            injectTo: 'head',
          });
        }
      }
      return tags.length > 0 ? tags : undefined;
    },
    buildApp: {
      order: 'pre',
      async handler() {
        state.app = true;
      },
    },
    async generateBundle() {
      // Once per build: only the client output is what gets finalized.
      const config = this.environment?.config;
      const client = (config?.consumer ?? 'client') === 'client';
      if (client) {
        built = undefined;
        manifestInputs = undefined;
        state.prepared = undefined;
        state.pending = undefined;
      }
      const unusable = manifestSkipReason(options.siteUrl, {});
      const ready = unusable === undefined;
      // Otherwise said with the manifest.
      if (client && options.siteUrl && unusable && options.manifest === false)
        this.warn(`vite-seo: ${unusable.replace('site manifest', 'pipeline')}`);
      // A watched build is never finished: each change would need a clean dist.
      const finishes =
        ready &&
        !!config &&
        config.build.write !== false &&
        !config.build.watch;
      const runs = finishes && options.pipeline !== 'cli';
      // What the pipeline needs is collected here also when finalize runs it.
      const collects =
        client && (runs || (ready && options.pipeline === 'cli'));
      const adapters = resolveAdapters();
      if (
        !find('sitemap') &&
        !find('robots') &&
        !find('manifest') &&
        !find('feed') &&
        !find('llms') &&
        !options.content &&
        !options.manifest &&
        !adapters.some(({ routes }) => routes) &&
        !collects
      ) {
        return;
      }
      // Vite has emptied the folder by now, if it does.
      if (client && finishes)
        refuseEarlierOutput(resolve(root, config.build.outDir));
      const loader = await createServer({
        root,
        configFile: false,
        resolve: { alias },
        define,
        logLevel: 'silent',
        appType: 'custom',
        server: { middlewareMode: true, ws: false },
        optimizeDeps: { noDiscovery: true },
      });
      try {
        const warn = (message: string) => this.warn(message);
        const context = await loadContext(loader, adapters, 'build', warn);
        const generated = await produce(loader, context);
        // The pipeline writes sitemap.xml from the manifest routes.
        const finalized =
          manifestSkipReason(options.siteUrl, options.manifest) === undefined;
        for (const [fileName, { body }] of generated.files) {
          if (finalized && fileName === 'sitemap.xml') continue;
          if (runs && /\.md$|^llms(-full)?\.txt$/.test(fileName)) continue;
          this.emitFile({ type: 'asset', fileName, source: body });
        }
        const pipeline = collects
          ? await collectPipeline(
              adapters,
              adapterContext(loader, 'build', warn),
              context,
              generated,
            )
          : undefined;
        if (client && options.manifest !== false) {
          const inputs = await collectManifestInputs({
            siteUrl: options.siteUrl,
            base,
            templates: context.templates,
            sitemap: generated.sitemap,
            options: options.manifest,
          });
          if ('skipped' in inputs) {
            this.warn(`vite-seo: ${inputs.skipped}`);
          } else {
            if (pipeline) inputs.pipeline = pipeline;
            manifestInputs = inputs;
            this.emitFile({
              type: 'asset',
              fileName: INPUTS_FILE,
              source: `${JSON.stringify(inputs, null, 2)}\n`,
            });
          }
        }
        if (client) built = generated;
        if (runs && pipeline)
          state.prepared = {
            dist: resolve(root, config.build.outDir),
            inputs: {
              origin: new URL(options.siteUrl as string).origin + base,
              ...(manifestInputs && { manifest: manifestInputs }),
              options: pipeline,
            },
          };
      } finally {
        await loader.close();
      }
    },
    // Not reached when the build of another plugin fails.
    writeBundle() {
      const client =
        (this.environment?.config.consumer ?? 'client') === 'client';
      if (!client) return;
      state.pending = state.prepared;
      state.prepared = undefined;
    },
  };
}
