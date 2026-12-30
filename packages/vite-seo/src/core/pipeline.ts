/**
 * The work on a finished build, in one pass over its pages: generate what the
 * site lacks, complete the pages, write the manifest and the sitemap, check the
 * result and compress it.
 */
import { existsSync } from 'node:fs';
import { readFile, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { indexable } from '../check/rules/subjects';
import { ALL_RULES, checkSite, isShell } from '../check/run';
import type { CheckConfig, Report } from '../check/types';
import { completePage } from '../complete';
import { completable } from '../complete/head';
import {
  type Addition,
  COMPLETE_KINDS,
  type CompleteKind,
  type SiteIdentity,
} from '../complete/types';
import { HASHES_FILE, hashesJson } from '../generate/hashes';
import { llmsOutputs } from '../generate/llms';
import {
  type MarkdownCopy,
  markdownCopies,
  markdownTwin,
} from '../generate/markdown';
import {
  DEFAULT_ROBOTS,
  type RobotsSwitches,
  robotsTxt,
} from '../generate/robots';
import {
  type PageDates,
  ownLastmod,
  pageDate,
  sitemapFiles,
} from '../generate/sitemap';
import { checkKey, keyFile } from '../indexnow/key';
import { INPUTS_FILE, type ManifestInputs } from '../manifest/collect';
import {
  MANIFEST_FILE,
  SITEMAP_FILE,
  manifestOf,
  pageLanguages,
  refuseForeign,
  replaceFile,
  writeManifest,
} from '../manifest/finalize';
import { precompress } from '../manifest/precompress';
import type { MetadataRoute } from '../types';
import type { MarkdownSource } from './adapter';
import { mapParallel } from './parallel';
import { parseRobots } from './robots';
import { type Site, loadSite, pageUrl, publishedUrl } from './site';

export type PipelineOptions = {
  site?: SiteIdentity;
  robots: false | RobotsSwitches;
  llms: false | { exclude: string[]; source?: MetadataRoute.Llms };
  markdown: { fromHtml: boolean; sources: MarkdownSource[] };
  /** Page path to the date of its content source. */
  contentLastmod: Record<string, string>;
  complete: false | Record<CompleteKind, boolean>;
  /** The user set `robots`: say so when a `robots.txt` of the build is kept. */
  robotsSet?: boolean;
  check: false | CheckConfig;
  hashes: boolean;
  /** Write the key file of IndexNow. Absent: off. */
  indexnow?: { key: string };
};

/** Everything on, for a site nothing is known about. */
export function defaultPipelineOptions(): PipelineOptions {
  return {
    robots: { ...DEFAULT_ROBOTS },
    llms: { exclude: [] },
    markdown: { fromHtml: true, sources: [] },
    contentLastmod: {},
    complete: Object.fromEntries(
      COMPLETE_KINDS.map((kind) => [kind, true]),
    ) as Record<CompleteKind, boolean>,
    check: {},
    hashes: true,
  };
}

export type PipelineInputs = {
  /** The site URL; its path is the base the site is served under. */
  origin: string;
  /** Without it no `site-manifest.json` is written. */
  manifest?: ManifestInputs;
  options: PipelineOptions;
};

export type PipelineResult = {
  /** As completed. */
  site: Site;
  report?: Report;
  added: Addition[];
  notices: string[];
  /** The files written, sorted, without the compressed ones. */
  written: string[];
};

/** Said of a `dist`, whose name goes before it. */
export const ALREADY_FINALIZED = `already holds ${MANIFEST_FILE}: the Vite plugin finished this build; remove "vite-seo finalize" from the build script, or set the plugin option pipeline: "cli"`;

/** Whether the switches ask for anything a `robots.txt` may not say. */
const customRobots = (robots: RobotsSwitches) =>
  Object.values(robots).some((allowed) => !allowed);

/** The sitemap of a build without a manifest. */
function plainSitemap(
  site: Site,
  content: Record<string, string>,
  dates: PageDates,
): { files: Map<string, string>; listed: Set<string> } {
  const pages = site.pages.filter((page) => completable(site, page));
  const sources = { explicit: {}, content, pages: dates };
  const ignoreSlash = site.trailingSlash === 'ignore';
  const urls = pages.map((page) => {
    const url = publishedUrl(site, page);
    const languages = pageLanguages(page, url);
    return {
      url,
      lastModified: ownLastmod(page.path, page, sources, ignoreSlash),
      ...(languages && { alternates: { languages } }),
    };
  });
  return {
    files: sitemapFiles(urls, site.origin + site.base),
    listed: new Set(pages.map((page) => page.file)),
  };
}

/** `log` gets each notice as it comes. */
export async function runPipeline(
  dist: string,
  inputs: PipelineInputs,
  log: (message: string) => void = () => {},
): Promise<PipelineResult> {
  const { origin, manifest, options } = inputs;
  if (options.indexnow) checkKey(options.indexnow.key);
  if (manifest && existsSync(join(dist, MANIFEST_FILE)))
    throw new Error(`vite-seo: ${dist} ${ALREADY_FINALIZED}`);

  const site = await loadSite(dist, {
    origin,
    ...(manifest && {
      trailingSlash: manifest.options.trailingSlash,
      aliasHosts: manifest.options.aliasHosts,
      redirects: manifest.redirects,
      notFound: manifest.options.notFound,
    }),
    markdown: options.markdown.fromHtml,
    ignoreManifest: true,
  });
  // Before anything is written: the build is then still as it was.
  if (manifest) refuseForeign(site, [SITEMAP_FILE]);
  if (options.indexnow) await hasKeyFile(site, options.indexnow.key);

  const notices: string[] = [];
  const notice = (message: string) => {
    notices.push(message);
    log(message);
  };
  const written = new Set<string>();
  const write = async (file: string, body: string) => {
    await replaceFile(site, file, body);
    site.files.add(file);
    written.add(file);
  };

  // Generate.
  const shell = isShell(site);
  if (shell) notice('no prerendered pages; generate and complete skipped');
  const { copies, notices: copyNotices } = markdownCopies(
    site,
    options.markdown.sources,
    { fromHtml: options.markdown.fromHtml && !shell },
  );
  for (const message of copyNotices) notice(message);
  await writeGenerated(site, copies, options, shell, write, notice);

  // Complete. A date it adds is not one the author gave the page.
  const dates = new Map(site.pages.map((page) => [page, pageDate(page)]));
  const added: Addition[] = [];
  if (options.complete && !shell) {
    const copyOf = new Map(copies.map((copy) => [copy.path, copy.file]));
    const markdown = new Map<string, string>();
    for (const { path } of site.pages) {
      const file = copyOf.get(path) ?? markdownTwin(site, path);
      if (file)
        markdown.set(path, pageUrl(site, `/${file}`).slice(site.origin.length));
    }
    const opts = { kinds: options.complete, site: options.site, markdown };
    const completed = await mapParallel(site.pages, async (page) => {
      const bytes = await readFile(join(dist, page.file));
      const html = bytes.toString('utf8');
      // Written back, the characters of another encoding would be lost.
      if (completable(site, page) && !bytes.equals(Buffer.from(html)))
        return {
          added: [],
          notices: [`nothing added to ${page.path}: it is not UTF-8`],
        };
      const { html: result, ...said } = completePage(site, page, html, opts);
      if (result !== undefined) await write(page.file, result);
      return said;
    });
    for (const page of completed) {
      for (const message of page.notices) notice(message);
      added.push(...page.added);
    }
  }

  // Manifest and sitemap.
  let listed: Set<string> | undefined;
  if (manifest) {
    const result = manifestOf(
      site,
      manifest,
      options.contentLastmod,
      notice,
      dates,
    );
    for (const file of await writeManifest(site, result)) {
      site.files.add(file);
      written.add(file);
    }
    listed = result.listed;
    site.fromManifest = true;
    const { routes, redirects = [] } = result.manifest;
    site.redirects = redirects.map(({ from, to }) => ({ from, to }));
    site.dynamic = routes
      .filter((route) => route.kind === 'dynamic')
      .map((route) => route.path);
  } else if (!site.files.has(SITEMAP_FILE)) {
    const sitemap = plainSitemap(site, options.contentLastmod, dates);
    refuseForeign(site, sitemap.files.keys());
    for (const [file, xml] of sitemap.files) await write(file, xml);
    listed = sitemap.listed;
  }
  // Else the sitemap of the build, which `loadSite` read, stands.
  if (listed)
    for (const page of site.pages) page.inSitemap = listed.has(page.file);
  if (options.hashes)
    await write(
      HASHES_FILE,
      hashesJson(
        site,
        indexable(site).filter((page) => page.inSitemap),
      ),
    );
  if (options.indexnow) {
    const { key } = options.indexnow;
    // Again: the pipeline may have written a file of that name.
    if (!(await hasKeyFile(site, key))) await write(keyFile(key), key);
  }

  const report = options.check
    ? checkSite(site, ALL_RULES, options.check)
    : undefined;

  // The inputs are not part of the site: they must never be deployed.
  await rm(join(dist, dirname(INPUTS_FILE)), { recursive: true, force: true });
  if (manifest?.options.precompress) await precompress(dist);
  return {
    site,
    ...(report && { report }),
    added,
    notices,
    written: [...written].sort(),
  };
}

/** Whether the build has the key file; fails when that is another file. */
async function hasKeyFile(site: Site, key: string): Promise<boolean> {
  const file = keyFile(key);
  if (!site.files.has(file)) return false;
  if ((await readFile(join(site.dist, file), 'utf8')).trim() === key)
    return true;
  throw new Error(
    `vite-seo: ${file} is already in the build and does not hold the IndexNow key`,
  );
}

/** Writes the markdown copies, and the `robots.txt` and `llms*.txt` missing. */
async function writeGenerated(
  site: Site,
  copies: MarkdownCopy[],
  options: PipelineOptions,
  shell: boolean,
  write: (file: string, body: string) => Promise<void>,
  notice: (message: string) => void,
): Promise<void> {
  const { robots, llms } = options;
  // Made before the copies are files of the build, which count as kept ones.
  const texts =
    llms && (llms.source || !shell)
      ? llmsOutputs(site, copies, { ...llms, siteName: options.site?.name })
      : new Map<string, string>();
  await mapParallel(copies, ({ file, body }) => write(file, body));
  if (robots && !site.files.has('robots.txt')) {
    const sitemap = `${site.origin}${encodeURI(site.base)}/${SITEMAP_FILE}`;
    const text = robotsTxt(robots, sitemap);
    await write('robots.txt', text);
    site.robots = parseRobots(text);
  } else if (robots && (options.robotsSet || customRobots(robots))) {
    notice('robots.txt already in the build is kept');
  }
  for (const [file, text] of texts)
    if (!site.files.has(file)) await write(file, text);
}
