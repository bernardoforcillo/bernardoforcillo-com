# @bernardoforcillo/vite-seo

SEO and GEO (generative engine optimization) for any Vite site. At the end of
`vite build` the plugin reads the finished HTML, whatever framework made it, and:

- [generates](#generate) `sitemap.xml`, `robots.txt`, `llms.txt` and a markdown
  copy of every page;
- [completes](#complete) the pages with the head tags and JSON-LD they lack;
- [checks](#check) the result, and fails the build on what is broken;
- writes a [site manifest](#site-manifest) (`site-manifest.json`) for the Go
  server [`amaro/addons/site`](https://github.com/bernardoforcillo/amaro/tree/v0.6.0/addons/site).

[Convention files](#convention-files) add RSS, Atom and JSON feeds and a web app
manifest, and [`vite-seo indexnow`](#indexnow) tells search engines what changed.
Frameworks are adapters: [TanStack](#tanstack) is the first, with a
Next.js-style Metadata API for its routes.

The package makes a site readable and citable by search engines and AI
assistants. It cannot make an engine rank it or cite it.

## Installation

```sh
pnpm add -D @bernardoforcillo/vite-seo
```

Install it as a regular dependency if the code of the site imports it, as with
`defineSeo`. Every peer dependency is optional; which ones you need depends on
what you import:

| Entry | Holds | Needs |
| --- | --- | --- |
| `@bernardoforcillo/vite-seo` | [JSON-LD helpers](#json-ld-helpers), types | nothing |
| `@bernardoforcillo/vite-seo/vite` | The [plugin](#vite-plugin) and the [check](#check) | `vite` (>=6) |
| `@bernardoforcillo/vite-seo/tanstack` | `defineSeo` | nothing |
| | `tanstack()` | `vite` and `@tanstack/react-router` (^1); `react` and `react-dom` (^19) for the [markdown prerender](#markdown-prerender) |
| `vite-seo` (command) | `finalize`, `check`, `indexnow` | nothing |

The root, `/vite` and the command load without TanStack and React.

Coming from 0.2? See
[Migrating from 0.2](https://github.com/bernardoforcillo/bernardoforcillo-com/blob/main/packages/vite-seo/changelog.md#migrating-from-02).

## Vite plugin

```ts
// vite.config.ts
import { defineConfig } from "vite";
import { viteSeo } from "@bernardoforcillo/vite-seo/vite";

export default defineConfig({
  plugins: [
    viteSeo({
      siteUrl: "https://example.com",
      content: { dir: "content" },
    }),
  ],
});
```

Options:

| Option | Default | Meaning |
| --- | --- | --- |
| `dir` | `"src"` | Folder (relative to the Vite root) holding the convention files. |
| `siteUrl` | none | Site origin, for example `https://example.com`. Used for the automatic `Sitemap:` line in `robots.txt` and to absolutise URLs in feeds, `llms.txt` and prerendered links. It must be an origin: a path goes in Vite's `base`. `metadataBase` is not read at build time. |
| `content` | none | `{ dir, baseUrl? }`: folder of markdown files, see [Content](#content). |
| `manifest` | on when `siteUrl` is set | `false` or the options of the [site manifest](#site-manifest). Not to be confused with `manifest.ts`, the web app manifest. |
| `markdown.fromHtml` | `true` | Make a [markdown copy](#markdown-copies) of each page from its HTML. |
| `site` | none | Who the site is: `{ name, type?, logo?, sameAs?, author? }`, see [Complete](#complete). |
| `robots` | everything allowed | `false`, or the [crawler switches](#robotstxt) of the generated `robots.txt`. |
| `llms` | on | `false`, or `{ exclude }`: see [`llms.txt` from the pages](#llmstxt-from-the-pages). |
| `complete` | every kind | `false`, or the [kinds](#complete) to turn off, as `{ breadcrumbs: false }`. |
| `check` | on | `false`, or the options of [`checkSite`](#check). |
| `hashes` | `true` | Write `vite-seo.hashes.json`, see [Page hashes](#page-hashes). |
| `indexnow` | none | `{ key }`: write the key file of [IndexNow](#indexnow). Needs `siteUrl` and `hashes`. |
| `adapters` | `[]` | Sources of routes, pages, markdown and dates, such as [`tanstack()`](#tanstack), see [Adapters](#adapters). |
| `pipeline` | `"build"` | `"cli"` leaves the [pipeline](#build-pipeline) to `vite-seo finalize`. |
| `routeTree` | `src/routeTree.gen.ts` if it exists | **Deprecated**, goes away in 0.4: use [`tanstack({ routeTree })`](#tanstack-options). |
| `markdown.prerender` | on when a route tree exists | **Deprecated**, goes away in 0.4: use [`tanstack({ prerender })`](#tanstack-options). |

In dev, the files of the convention files and of the content are served by a
middleware. What is made from the built HTML exists only in a build.

## Build pipeline

With `siteUrl` set, the plugin works on the finished build, whatever framework
made its HTML:

1. **Scan** every HTML file, once.
2. **[Generate](#generate)** the markdown copies, `robots.txt` and `llms.txt`.
3. **[Complete](#complete)** the pages with the head tags and JSON-LD they lack.
4. Write the **[site manifest](#site-manifest)**, `sitemap.xml` and the page
   hashes.
5. **[Check](#check)** the result. Errors fail the build, warnings do not.
6. **Precompress** text files to `.br` and `.gz`.

The build log lists what was added to each page and what was kept.

It runs after every page is written: after the last `buildApp` hook where the
framework builds through Vite's `buildApp`, as TanStack Start does, else after
the `closeBundle` hooks of the client build. Plugins have a `buildApp` hook from **Vite 7**
on: a framework that prerenders in it needs at least that. The pipeline does not
run without `siteUrl`, with `build.write: false`, or in a watched build
(`vite build --watch`); the build then emits only what the convention files and
the content give.

The output folder must be empty when the build starts. Vite does not empty one
outside its root, as with `root: "src"` and `outDir: "../dist"`: set
`build.emptyOutDir: true`. Else the second build stops, as it cannot tell its
own old files from yours.

With Vite's `base` at a path, as `/repo/`, that is where the site is: canonicals,
`sitemap.xml` and markdown links have it, while the paths in
`site-manifest.json` stay relative to it. A relative `base`, or one on another
host, counts for assets only.

If something writes or changes HTML **after** `vite build`, let the command line
run the pipeline instead, as the last step:

```ts
viteSeo({ siteUrl: "https://example.com", pipeline: "cli" });
```

```json
{
  "scripts": {
    "build": "vite build && node scripts/more-pages.mjs && vite-seo finalize dist/client"
  }
}
```

`finalize` exits 1 when the check finds errors. On a build the plugin already
finished it changes nothing but outdated `.br` and `.gz` files, and says that it
can go; it exits 1 if an `index.html` was added since. It needs the manifest:
`pipeline: "cli"` with `manifest: false` is an error. With `pipeline: "cli"`,
never deploy a build on which `finalize` did not run: `.vite-seo/` would still be
in it.

The output is the same for the same input. The one clock reading is
`generatedAt` in `site-manifest.json`; set `SOURCE_DATE_EPOCH` to fix it.

## Generate

A file already in the build is kept as it is: a `public/robots.txt`, a
`public/llms.txt` or a hand-written `about.md` stays yours.

When no page has text, as in a client-only SPA, there is nothing to make copies
or an `llms.txt` from, and nothing is completed.

### `robots.txt`

Without a `robots.txt` in `public` and without `robots.ts`, one is written from
three switches, all `true` by default, with the `Sitemap:` line:

```ts
viteSeo({
  siteUrl: "https://example.com",
  robots: { search: true, aiSearch: true, aiTraining: false },
});
```

| Switch | Crawlers |
| --- | --- |
| `search` | Every crawler not named (`*`), such as Googlebot, Bingbot, DuckDuckBot and Applebot |
| `aiSearch` | OAI-SearchBot, ChatGPT-User, PerplexityBot, Claude-SearchBot, Claude-User |
| `aiTraining` | GPTBot, Google-Extended, ClaudeBot, CCBot, Applebot-Extended, meta-externalagent |

The agents of `aiSearch` and `aiTraining` are named only when their switch
differs from `search`. The list was last checked on 2026-12-29; each entry
carries its source in
[`src/core/crawlers.ts`](https://github.com/bernardoforcillo/bernardoforcillo-com/blob/main/packages/vite-seo/src/core/crawlers.ts).

### Sitemap

`sitemap.xml` lists the indexable pages of the build: not the 404, no `noindex`,
no meta refresh, and a canonical that is absent or the page itself. A page built
as `about.html` has the URL `/about`, or `/about.html` when the links and
canonicals of the site have only that form. Each has:

- `lastmod`, the first of: `lastModified` in `sitemap.ts`; the page's own (of
  its one article, or of its `WebPage` node)
  `dateModified` or `article:modified_time`, then `datePublished` or
  `article:published_time`; the date of its content entry or adapter; the newest
  date of the indexable pages under it; `staticLastmod`. It is never the build
  date. The last two need the [site manifest](#site-manifest).
- its `hreflang` alternates, from `sitemap.ts` or else from the page.

Above 50,000 URLs or 50 MB, `sitemap.xml` is an index of `sitemap-1.xml`,
`sitemap-2.xml` and so on.

### Markdown copies

Every page of the sitemap gets a markdown file: `/` is `index.md`, `/about` is
`about.md`. It is the page's content entry or prerendered route if there is one,
else what an adapter gives, else the main content of its HTML (`<main>`, then
`<article>`, then the largest block of text). `markdown: { fromHtml: false }`
turns off the last. There is no copy for the 404 page. A content entry with no
page in the build, as on a client-only site, still gets its file.

### `llms.txt` from the pages

Without [`llms.ts`](#llmstxt), `llms.txt` lists the same pages by their
first path segment, with titles, descriptions and links to the markdown copies.
`llms-full.txt` holds the text of those copies. With `llms.ts`, its links to the
404, to noindex pages and to excluded paths are left out; not so with
`pipeline: "cli"`, where `vite build` already emits what `llms.ts` returns.

```ts
viteSeo({
  siteUrl: "https://example.com",
  llms: { exclude: ["/admin", "/policies"] },
});
```

`exclude` takes path prefixes, matched by whole segments.

### Page hashes

`vite-seo.hashes.json` holds a SHA-256 of the main text of each page in the
sitemap. Comparing it with that of the previous release tells which pages
changed, which is what [`vite-seo indexnow`](#indexnow) does.

```json
{
  "version": 1,
  "site": "https://example.com",
  "algorithm": "sha256",
  "pages": {
    "/": "9f86d081884c7d65...",
    "/caf%C3%A9": "2c26b46b68ffc68f..."
  }
}
```

`site` is the site URL with Vite's `base`, without a final slash. The keys of
`pages` are encoded URL paths: `site` followed by a key is the URL of the page.
With `manifest: false`, that URL ends with a slash when the canonical of the page
does; otherwise `trailingSlash` decides.

### Adapters

An adapter supplies what the HTML cannot tell. It is a plain object with a
`name` and one or both of these functions:

| Function | Returns | Runs |
| --- | --- | --- |
| `routes` | `templates`, the routes of the framework, and `pages`, entries like those of the [content](#content) | Before the convention files, which get the pages in [`ctx.pages`](#the-context-argument), in the build and in dev |
| `collect` | `markdown` and `lastmod` for pages of the build | After the convention files, in the client build only |

```ts
import type { Adapter } from "@bernardoforcillo/vite-seo/vite";

const cms: Adapter = {
  name: "cms",
  // `load` imports a module of the site through Vite; `mode` is "build" or
  // "dev"; `warn` reports a problem that does not stop the build.
  async routes({ root, siteUrl, load, mode, warn }) {
    return {
      templates: [{ path: "/news/$id", dynamic: true }],
      pages: [
        {
          slug: "about",
          url: "/about",
          title: "About",
          tags: [],
          body: "# About\n",
          file: "cms:about",
        },
      ],
    };
  },
  async collect() {
    return {
      markdown: [{ path: "/team", body: "# Team\n", from: "cms" }],
      lastmod: { "/team": "2026-01-31" },
    };
  },
};
```

For each page the first source wins, in this order:

1. the content entries;
2. the `pages` of `routes`, adapter by adapter in the order of `adapters`;
3. what `collect` returns, in the same order;
4. for markdown, the HTML of the page.

A date in the page itself comes before all of these: see [Sitemap](#sitemap).

An adapter that throws fails the build. In dev it is reported, and its pages are
missing.

## Complete

The pipeline adds to each indexable page what it lacks and the build knows.
**It never overwrites**: a tag or JSON-LD node you wrote is not edited, and is
reused by its `@id` where the new nodes refer to it. Additions are new tags and
one new JSON-LD block at the end of `<head>`.

| Kind | Adds |
| --- | --- |
| `canonical` | `<link rel="canonical">` with the page's own URL, in the form `trailingSlash` asks for |
| `ogUrl` | `og:url`, the canonical |
| `ogSiteName` | `og:site_name`, from `site.name` |
| `markdownLink` | `<link rel="alternate" type="text/markdown">` to the markdown copy |
| `graph` | The `WebPage` and, with `site`, the `WebSite`, its `Organization` or `Person`, and the author, linked by `@id` |
| `fields` | What the page's article lacks: `headline`, `description`, `image`, dates, `mainEntityOfPage`, `author` |
| `breadcrumbs` | A `BreadcrumbList` from the path, when every page above it exists |

```ts
viteSeo({
  siteUrl: "https://example.com",
  site: {
    name: "Example",
    type: "Organization", // or "Person"
    logo: "/logo.png",
    sameAs: ["https://github.com/example"],
    author: { name: "Ada Example", url: "https://example.com/ada" },
  },
  complete: { breadcrumbs: false },
});
```

Left alone: the 404, noindex pages, pages with a meta refresh, pages whose
canonical is another page, and files that are not UTF-8 or have no `</head>`.

## Convention files

Create the files in the `src` folder (configurable with `dir`). Each default
export can be a value or a function (also async). Types live in `MetadataRoute`.
When it is a function it receives the [context argument](#the-context-argument).

### Sitemap, robots and manifest

```ts
// src/sitemap.ts
import type { MetadataRoute } from "@bernardoforcillo/vite-seo";

export default (): MetadataRoute.Sitemap => [
  { url: "https://example.com/", lastModified: new Date(), priority: 1 },
  { url: "https://example.com/about", changeFrequency: "monthly" },
];
```

```ts
// src/robots.ts
import type { MetadataRoute } from "@bernardoforcillo/vite-seo";

export default (): MetadataRoute.Robots => ({
  rules: { userAgent: "*", allow: "/", disallow: "/admin" },
});
```

```ts
// src/manifest.ts
import type { MetadataRoute } from "@bernardoforcillo/vite-seo";

export default (): MetadataRoute.Manifest => ({
  name: "My site",
  short_name: "Site",
  start_url: "/",
  display: "standalone",
  icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }],
});
```

With `siteUrl` set and `manifest` not `false`, `sitemap.xml` is
[made from the pages](#sitemap) of the build, and `sitemap.ts` only adds details
to them. In `vite dev`, and with `manifest: false`, `sitemap.xml` is what
`sitemap.ts` returns.

With `siteUrl` set, a `lastModified` must be a `Date`, `YYYY-MM-DD` or an
RFC 3339 date-time (`2026-01-31T10:00:00Z`); anything else fails the build.

With `siteUrl` set, if `sitemap.ts` exists and `robots.ts` does not declare
`sitemap`, the line `Sitemap: https://example.com/sitemap.xml` is appended to
`robots.txt` automatically. If `manifest.ts` exists, a `<link rel="manifest">`
is also injected into the HTML.

### Content

The `content` option points at a folder of markdown files with YAML
frontmatter. They become entries available to the convention files, the feed,
`llms.txt` and the per-page `.md` output.

```md
---
title: "Hello: world & co"
description: A short greeting
date: 2026-03-04T10:00:00Z
tags: [greetings, intro]
---
# Hello

Post body.
```

Frontmatter fields: `title`, `description`, `date`, `updated`, `tags` (a list
or a single value), `url` (overrides the derived URL) and `draft` (`true` skips
the file). The title falls back to the first `# heading`, then to the last segment of the slug (`index.md` gives "index").

- The URL comes from the path inside `dir`: `blog/hello.md` is `/blog/hello`,
  `blog/index.md` is `/blog`, `index.md` is `/`. `baseUrl` prefixes the URL
  (and the output path): `content: { dir: "content", baseUrl: "/docs" }`.
- Entries are sorted by `date` descending, then by title.
- An invalid date, invalid YAML or two entries with the same URL fail the build
  with a message naming the files.
- Each entry has this shape (`ContentEntry`): `slug`, `url`, `title`,
  `description?`, `date?`, `updated?` (ISO 8601 strings), `tags`, `body`, `file`.

### Feed

`src/feed.ts` produces `feed.xml` (RSS 2.0) and optionally `atom.xml` (Atom 1.0)
and `feed.json` (JSON Feed 1.1). Pick the formats with `formats` (default
`["rss"]`).

```ts
// src/feed.ts
import type { ConventionContext, MetadataRoute } from "@bernardoforcillo/vite-seo";

export default (ctx: ConventionContext): MetadataRoute.Feed => ({
  title: "My site",
  link: ctx.siteUrl ?? "/",
  description: "Latest posts",
  formats: ["rss", "atom", "json"],
  items: ctx.content.map((e) => ({
    title: e.title,
    url: e.url,
    summary: e.description,
    date: e.date,
    tags: e.tags,
  })),
});
```

A feed item accepts `title`, `url`, `id?`, `summary?`, `content?`,
`contentText?`, `date?`, `updated?`, `authors?` (`{ name, email?, url? }[]`) and
`tags?`. The feed itself accepts `title`, `link`, `description?`, `language?`,
`updated?` and `formats?`. Relative URLs are made absolute with `siteUrl`.
Text is escaped, illegal XML characters are removed and `]]>` inside CDATA is
split safely.

**Link discovery**: for every emitted format the plugin injects
`<link rel="alternate" type="application/rss+xml" title="..." href="/feed.xml">`
(or `application/atom+xml` / `application/feed+json`) into the HTML `<head>`.

### `llms.txt`

`src/llms.ts` produces `llms.txt` following [llmstxt.org](https://llmstxt.org):

```ts
// src/llms.ts
import type { ConventionContext, MetadataRoute } from "@bernardoforcillo/vite-seo";

export default (ctx: ConventionContext): MetadataRoute.Llms => ({
  title: "My site",
  summary: "What this site is about",
  sections: [
    {
      title: "Posts",
      links: ctx.content.map((e) => ({ title: e.title, url: e.url, notes: e.description })),
    },
    { title: "Extras", optional: true, links: [{ title: "About", url: "/about" }] },
  ],
});
```

Output: `# title`, a `> summary` blockquote, optional `details` paragraphs, then one
`## Section` per section with `- [title](url): notes` lines. Sections marked
`optional` are merged into a final `## Optional` section. URLs are made
absolute with `siteUrl`.

`llms-full.txt` contains, for each page with a markdown copy, `# title`, the
absolute URL and the markdown body, separated by `---`. The
[pipeline](#build-pipeline) writes it, in the order of `llms.txt`. In dev, and
where the pipeline does not run in the build, it is emitted when `llms.ts`
exists **and** there is a content entry or prerendered page: content first
(non-draft, date descending), then prerendered pages not covered by content.

### The context argument

A convention function receives one argument (`ConventionContext`):

| Field | Meaning |
| --- | --- |
| `content` | Entries read from the `content` folder (empty without the option). |
| `pages` | Pages of the [adapters](#adapters), such as those of the [markdown prerender](#markdown-prerender) (empty without any). Same shape as `content`. |
| `siteUrl` | The `siteUrl` option, when set. |

This applies to `sitemap.ts`, `robots.ts`, `manifest.ts`, `feed.ts` and
`llms.ts`. Values that are not functions receive nothing. Feeds usually use
`content` only: site pages are not feed entries.

### Per-page `.md` files

Every content entry and prerendered page gives the [markdown
copy](#markdown-copies) of its page: `/` is `index.md`, `/about` is `about.md`,
and an entry coming from an `index.md` source is `<url>/index.md`. Each file
starts with generated frontmatter (`title`, `url`, and `description` / `date`
when present) followed by the body. A `.md` that would overwrite a generated file
(`feed.xml`, `llms.txt`, `sitemap.xml`, ...) fails the build; so do two entries
mapping to the same file. An entry for the 404 is dropped with a notice.

`amaro/addons/site` serves them at their direct URL (`/blog/hello.md`), with a
`Link: <...>; rel="canonical"` header pointing back to the page. It does not
negotiate them through `Accept: text/markdown`.

## Site manifest

`site-manifest.json` (version 2) lists every page of the build with its file,
whether it is indexable, its canonical URL, `lastmod` and markdown alternate,
plus the redirects. [`amaro/addons/site`](https://github.com/bernardoforcillo/amaro/tree/v0.6.0/addons/site)
serves a build from it. It needs `siteUrl`. The [pipeline](#build-pipeline)
writes it, in the build or, with `pipeline: "cli"`, in `vite-seo finalize`.

Nothing else may write `sitemap.xml`: the build fails if the file is already
there. With TanStack Start, set `sitemap.enabled` to `false`, and remove any
`public/sitemap.xml` or script that generates one:

```ts
tanstackStart({
  prerender: { enabled: true, crawlLinks: true },
  sitemap: { enabled: false },
});
```

### Options

```ts
viteSeo({
  siteUrl: "https://example.com",
  manifest: {
    trailingSlash: "never",
    aliasHosts: ["www.example.com"],
    redirects: [{ from: "/blog-old/:slug", to: "/blog/:slug", status: 301 }],
    staticLastmod: "2026-01-31",
  },
});
```

| Option | Default | Meaning |
| --- | --- | --- |
| `trailingSlash` | `"never"` | `"never"`, `"always"` or `"ignore"`: the form of page URLs. |
| `aliasHosts` | `[]` | Other bare hostnames that serve the site. |
| `redirects` | `[]` | List, or a (possibly async) function returning it, of `{ from, to, status? }`. `from` and `to` accept `:name` (one segment) and a final `*name`; `status` is 301 (default) or 308. A redirect that shadows a page, or points to a path that is not one, fails. |
| `staticLastmod` | none | `YYYY-MM-DD` for pages with no better date. |
| `notFound` | `404.html`, else `404/index.html` | File served for unknown URLs. |
| `precompress` | `true` | Write `.br` and `.gz` files. |

`manifest: false` turns the manifest off. `sitemap.xml` is then what is in the
build or what `sitemap.ts` returns, else it is made from the pages.

### What ends up in it

- The pages are the `index.html` files of the build, so every page must be
  prerendered. Route templates with no page are left out, with a warning, and so
  are pages built as `about.html`, which are still in `sitemap.xml`.
- A page with `noindex` is `index: false` and stays out of `sitemap.xml`.
- `lastmod` is that of the [sitemap](#sitemap).
- `sitemap.ts` entries that are not an indexable page of the build are left out
  of `sitemap.xml`, with a warning.

The JSON Schema ships with the package as
`schema/site-manifest.v2.schema.json`.

### Serving and checking

In Go (`go get github.com/bernardoforcillo/amaro@v0.6.0`), with `build` an
`fs.FS` rooted at the client output:

```go
m, err := site.Load(build) // reads and validates site-manifest.json
if err != nil {
	log.Fatal(err)
}
app := amaro.New(amaro.WithRouter(routers.NewTrieRouter()))
if err := site.Register(app, m, build, site.Options{HealthPath: "/healthz"}); err != nil {
	log.Fatal(err)
}
```

In CI, check the build against the previous release before deploying:

```sh
go run github.com/bernardoforcillo/amaro/addons/site/cmd/site@v0.6.0 \
  check dist/client --previous https://example.com/site-manifest.json
```

Leave `--previous` out on the first release.

## Check

`vite-seo check` reads a built site and reports what is wrong with its SEO and
its readiness for AI search. The [pipeline](#build-pipeline) runs the same rules
at the end of the build, with the `check` option; the command is for any other
`dist`, and for its report formats:

```sh
vite-seo check dist/client --format sarif --output seo.sarif
```

```text
usage: vite-seo check <dist> [--origin <url>] [--format text|json|sarif] [--output <file>] [--rule <id>=error|warning|off]... [--ignore <path-prefix>]...
```

- `--origin` is the site URL. It is required without a `site-manifest.json`. A
  path in it, such as `https://example.github.io/repo`, is the base the site is
  served under, also when there is a manifest.
- `--format` is `text` (the default), `json` or `sarif`, for GitHub code
  scanning.
- `--output` writes the report to a file and prints only the summary line, as
  `vite-seo check: 0 error(s), 12 warning(s)`, to stderr. Without it, the report
  goes to stdout. A file that cannot be written exits 2.
- `--rule` sets the severity of a rule, or turns it off. Repeat it for each rule.
- `--ignore` is a path prefix, matched by whole segments, that the server
  answers and the build does not hold, such as `/api`. Links and canonicals
  under it are not reported. Repeat it for each prefix.

The exit status is 0 when there is no error, 1 when there are errors, and 2 on a
wrong command line or a site that cannot be read. Warnings never fail the build,
and neither does the score: each page gets one from 0 to 100, and the text
report lists the worst pages.

Errors are kept for output that is broken. Everything else is a warning.
Pages that are noindex, and the 404 page, are not judged. When no page has text,
the site is a client-only SPA: page rules are skipped and one
`no-prerendered-pages` warning is reported.

| Rule | Severity | Fires when |
| --- | --- | --- |
| `title-missing` | warning | the page has no `<title>`, or an empty one |
| `title-duplicate` | warning | the title is also on another indexable page |
| `title-too-long` | warning | the title is longer than 70 characters |
| `description-missing` | warning | the page has no meta description |
| `description-duplicate` | warning | the description is also on another indexable page |
| `h1-missing` | warning | the page has no `<h1>` |
| `h1-multiple` | warning | the page has more than one `<h1>` |
| `og-url-mismatch` | warning | `og:url` and the canonical are different pages of the site |
| `canonical-missing` | warning | an indexable page has no canonical |
| `canonical-foreign-host` | warning | the canonical's host is neither the origin nor an alias host |
| `canonical-not-found` | error | the canonical is not a page of the build, or is a redirect source |
| `canonical-noindex` | error | the canonical is a noindex page |
| `noindex-in-sitemap` | warning | a noindex page is in the sitemap |
| `home-noindex` | error | the home page is noindex |
| `all-noindex` | error | every page but the 404 is noindex |
| `link-broken` | error | an internal link is not a page, a file or a redirect source of the build |
| `link-redirect` | warning | an internal link points to a redirect source, not to its target |
| `page-orphan` | warning | no page links to an indexable page, and the sitemap does not list it |
| `jsonld-invalid` | error | a JSON-LD block does not parse |
| `jsonld-unknown-type` | warning | a `@type` is not a schema.org type |
| `jsonld-required` | warning | a node lacks a property Google requires for its type |
| `jsonld-recommended` | warning | an article lacks a property Google recommends |
| `jsonld-dangling-id` | warning | an `@id` reference matches no node of the site |
| `hreflang-invalid` | error | an hreflang code is neither a language tag nor `x-default` |
| `hreflang-no-return` | error | an alternate page of the build does not link back |
| `hreflang-no-x-default` | warning | a page has two or more languages and no `x-default` |
| `markdown-missing` | warning | an indexable page has no markdown alternate, or its file is not in the build |
| `thin-content` | warning | an indexable page has fewer than 200 words |
| `article-no-date` | warning | an article has no publication or modification date |
| `article-no-author` | warning | an article has no author |
| `robots-blocks-ai-search` | warning | `robots.txt` disallows every AI search crawler |

Each finding links to the source of its rule. The same check runs from code:

```ts
import {
  ALL_RULES,
  checkSite,
  formatText,
  loadSite,
} from '@bernardoforcillo/vite-seo/vite';

const site = await loadSite('dist/client', { origin: 'https://example.com' });
const report = checkSite(site, ALL_RULES, {
  rules: { 'thin-content': 'off' },
  ignore: ['/api'],
});
console.log(formatText(report));
```

`checkSite` also takes `titleMaxLength` (70) and `thinWords` (200).
`formatJson(report)` and `formatSarif(report, site)` give the other formats.

## IndexNow

[IndexNow](https://www.indexnow.org) is a protocol to tell search engines, such
as Bing, which URLs changed. It is off by default and never part of the build:
`vite build` writes a key file, and a command to run **after the deploy** submits
the pages that changed since the previous release.

Choose a key of 8 to 128 characters among `a-z`, `A-Z`, `0-9` and `-`:

```sh
openssl rand -hex 16
```

```ts
viteSeo({
  siteUrl: "https://example.com",
  indexnow: { key: "your-key" },
});
```

The key is not a secret. It is public by design: the build writes it to
`<key>.txt`, and engines read it there to know that the site is yours. Keep the
same key from one release to the next.

Then, in the deploy job, save the [hashes](#page-hashes) of the live site,
deploy, and submit:

```sh
curl -sf -o previous.json https://example.com/vite-seo.hashes.json || true
# deploy dist/client here
vite-seo indexnow dist/client --previous previous.json
```

```text
usage: vite-seo indexnow <dist> --previous <url|file> [--endpoint <url>] [--dry-run]
```

- `--previous` is the hashes file of the previous release. Save it **before** the
  deploy: afterwards the live file is the new one, and nothing seems to have
  changed. A URL works too, where the previous release stays reachable, as with
  one URL per deployment.
- `--dry-run` prints what would be submitted, as `added <url>`, `changed <url>`
  or `removed <url>`, and sends nothing.
- `--endpoint` is `https://api.indexnow.org/indexnow` by default. One is enough:
  the engines share what they receive.

Before it submits, the command checks that the live site serves the key file.

- **First release.** Without previous hashes nothing is submitted, and the exit
  status is 0: IndexNow is not for pages that changed before you adopted it, and
  the sitemap covers those. A failed download of the previous hashes looks the
  same, since it leaves no file. The message `nothing submitted (first release)`
  on a later release means that.
- **Removed pages** are submitted too, as the protocol asks, so that engines see
  that they are gone or redirected.

The exit status is 0 when the pages are submitted or there is nothing to submit,
1 when a request fails or is refused, and 2 on a wrong command line or a build
without its hashes or its key file. If a refusal must not fail the deploy job,
add `|| true`. There is no automatic retry; the protocol asks not to send the
same URL again within ten minutes.

## TanStack

`@bernardoforcillo/vite-seo/tanstack` holds the two parts for a TanStack Router
or TanStack Start site: `defineSeo`, for the `head` of its routes, and the
adapter `tanstack()`, for the build. Each works without the other.

### `defineSeo`

Describe the title, Open Graph, Twitter, canonical and JSON-LD of a page, and get
the `head` of its route. Create a single instance with `defineSeo`, passing the
site-wide default metadata. It returns `rootHead` and `seo`.

```ts
// src/seo.ts
import { defineSeo } from "@bernardoforcillo/vite-seo/tanstack";

export const site = defineSeo({
  metadataBase: "https://example.com",
  title: { default: "My site", template: "%s | My site" },
  description: "Default description",
  openGraph: { siteName: "My site", type: "website" },
  twitter: { card: "summary_large_image" },
});
```

In the root route use `site.rootHead` as the `head`:

```tsx
// src/routes/__root.tsx
import { createRootRoute } from "@tanstack/react-router";
import { site } from "../seo";

export const Route = createRootRoute({
  head: site.rootHead,
});
```

In a page use `site.seo(...)`, in object form:

```tsx
// src/routes/about.tsx
import { createFileRoute } from "@tanstack/react-router";
import { site } from "../seo";

export const Route = createFileRoute("/about")({
  head: site.seo({
    title: "About us",
    description: "Our story",
    alternates: { canonical: "/about" },
  }),
});
```

or in function form, to use `loaderData` (or `params`):

```tsx
// src/routes/posts.$id.tsx
import { createFileRoute } from "@tanstack/react-router";
import { site } from "../seo";

type Post = { title: string; summary: string };

export const Route = createFileRoute("/posts/$id")({
  loader: async (): Promise<Post> => ({ title: "Hello", summary: "A post" }),
  head: site.seo<{ loaderData?: Post }>((ctx) => ({
    title: ctx.loaderData?.title,
    description: ctx.loaderData?.summary,
  })),
});
```

The default context type has optional `params` and `loaderData`, both
`unknown`. Narrow `loaderData` yourself by passing the generic, as in
`site.seo<{ loaderData?: Post }>(...)`.

#### Title and template

`title` accepts a string or `{ default, template, absolute }`.

- A string in the page (`title: "About us"`) is inserted into the site
  `template`: `"%s | My site"` produces `About us | My site`.
- `default` is the title used when the page does not define one.
- `absolute` ignores the template.

#### JSON-LD

Pass schema.org nodes with `jsonLd`. JSON-LD is emitted **as a single
`@graph`**: the site nodes (in `defineSeo`) and the page nodes (in `seo(...)`)
end up in one `<script type="application/ld+json">`, site nodes first. A single
node still produces a `@graph`.

```tsx
import { article, webSite } from "@bernardoforcillo/vite-seo";
import { defineSeo } from "@bernardoforcillo/vite-seo/tanstack";

const site = defineSeo({
  jsonLd: webSite({ id: "https://example.com/#website", name: "My site", url: "https://example.com" }),
});

head: site.seo({
  title: "My article",
  jsonLd: article({
    id: "https://example.com/blog/post#article",
    headline: "My article",
    datePublished: "2026-10-24",
    author: { name: "Bernardo Forcillo" },
    // link the page node to the site node
    isPartOf: { "@id": "https://example.com/#website" },
  }),
}),
```

Result: `{"@context":"https://schema.org","@graph":[<WebSite>,<Article>]}`.

- **Merge by `@id`**: nodes sharing the same `@id` become one (shallow merge;
  later keys, that is the page ones, win; the position is that of the first
  occurrence). Nodes without `@id` are never merged.
- **Containers**: you can also pass `{ "@context"?, "@graph": [...] }`; its
  nodes are flattened into the graph.
- **Different `@context`**: a node whose `@context` is not
  `https://schema.org` (or `http://schema.org`) cannot join the graph and is
  emitted in a separate `<script>` after the graph. On graph nodes the
  `@context` is removed (the graph carries it).
- **Root head**: `rootHead()` emits no JSON-LD. TanStack Router concatenates the
  scripts of all routes, so the site graph would appear twice (root and page);
  `seo(...)` emits it together with the page nodes. A route without `seo(...)`
  therefore has no JSON-LD.
- The serializer escapes `<` so the output is safe inside a `<script>`.

#### `cache` directive

`cache: { revalidate: 60 }` or `cache: false` is reserved: it is reported in the
result of `head()` (`head.cache`), but TanStack Router drops unknown keys on the
server path, and the [site manifest](#site-manifest) does not carry it. It has no
effect on HTTP caching.

#### Differences from Next

`seo` is bound to the instance created by `defineSeo`: it inherits the site
defaults from there, with no global state. You can have several independent
instances.

### TanStack options

```ts
// vite.config.ts
import { defineConfig } from "vite";
import { tanstack } from "@bernardoforcillo/vite-seo/tanstack";
import { viteSeo } from "@bernardoforcillo/vite-seo/vite";

export default defineConfig({
  plugins: [
    viteSeo({
      siteUrl: "https://example.com",
      adapters: [tanstack()],
    }),
  ],
});
```

| Option | Default | Meaning |
| --- | --- | --- |
| `routeTree` | `src/routeTree.gen.ts` | Module exporting `routeTree`, relative to the Vite root or absolute. |
| `prerender` | on | `false`, `true` or `{ createRouter?, strict? }`, see [Markdown prerender](#markdown-prerender). |

If the module is missing, fails to load or does not export `routeTree`, the build
fails with an error naming the file.

With TanStack Start, turn off its own sitemap: see
[Site manifest](#site-manifest).

### Markdown prerender

`tanstack()` renders every **static** route to HTML, converts it to markdown and
emits it as a `.md` file, which agents and crawlers can read next to the page. It
is **on by default**; turn it off with `tanstack({ prerender: false })`.

```ts
viteSeo({
  siteUrl: "https://example.com",
  adapters: [
    tanstack({
      prerender: {
        // module exporting createRouter(): your real router (with context/providers)
        createRouter: "src/router.tsx",
        // fail the build on the first route that cannot be prerendered
        strict: true,
      },
    }),
  ],
});
```

- **`createRouter`**: path (relative to the Vite root) of a module exporting a
  function `createRouter()`. It must use a **memory history**, because the router
  is moved with `router.history.replace(path)` in Node. Without it a plain router
  is created from the route tree.
- **`strict`**: by default a route that fails produces a build warning and is
  skipped; with `strict: true` the first failure fails the build.
- **Optional peers**: the prerender imports `react` and `react-dom/server`. If
  they are missing and the prerender is only on by default, it is skipped with a
  warning; if you enabled it explicitly (`true` or an object), the build fails.
- **Output**: the content of `<main>` (or `<article>`, or `<body>`) is converted
  to markdown after dropping `nav`, `header`, `footer`, `aside`, `script`,
  `style`, `noscript`, `svg` and `template`. Tables become GFM tables; relative
  links and images are resolved (absolute with `siteUrl`). The page title is the
  route `head` title, else the first `<h1>`, else the absolute route URL.
- **Skipped (with a warning)**: dynamic routes (parameters, `loader`,
  `beforeLoad` or a failing `head`), routes that fail to load or render,
  redirects, not-found matches, and pages that render empty (client-only
  content). Dynamic routes stay out until server rendering exists.
- Pages whose URL is already covered by a content entry are not prerendered
  again: content wins.

## JSON-LD helpers

The helpers build plain objects, for any framework: `article`, `product`,
`faqPage`, `breadcrumbList`, `organization` and `webSite`. They accept an
optional `id`, emitted as `@id` (right after `@type`) only when present; for
`faqPage` and `breadcrumbList` it is the second argument:
`faqPage(items, "https://example.com/faq#faq")`. `serializeJsonLd` turns a node
into text that is safe inside a `<script>`.

```ts
import { article, serializeJsonLd } from "@bernardoforcillo/vite-seo";

const json = serializeJsonLd(
  article({ headline: "My article", datePublished: "2026-10-24" }),
);
```

### schema.org types

Types are exported as types only (no runtime code):
`import type { Schema, Thing } from "@bernardoforcillo/vite-seo"`, for example
`const post: Schema.Article = { "@type": "Article", headline: "..." }`.

Known limit: to keep old object literals compiling
(`{ "@type": "Article", headline: "x" }`), `JsonLdObject` also accepts a generic
record, so the compiler does **not** reject properties with the wrong type (for
example `headline: 5`). The schema.org types are there for autocompletion.

## Known limits

- **`alternates` per page only.** With `defineSeo`, `canonical` and `languages` are declared in
  the `seo(...)` of each page; in `defineSeo` they are ignored, so `rootHead()`
  emits neither canonical nor hreflang links.
- **Several `openGraph.images`.** TanStack deduplicates meta tags by `property`,
  so with several images only the last `og:image` survives.
- **Dev serves direct URLs only.** In `vite dev` the generated files
  (`/feed.xml`, `/atom.xml`, `/feed.json`, `/llms.txt`, `/llms-full.txt`,
  `/page.md`, ...) are served at their direct URL. There is no `Accept`
  negotiation and no hot reload of content files:
  restart the dev server after editing them.
- **No user aliases or plugins in the build-time loader.** Convention files, the
  route tree and the `createRouter` module are loaded with a minimal Vite SSR
  loader that does **not** apply your aliases or plugins. Use relative imports.
- **`siteUrl` must be an origin** (`https://example.com`), not a URL with a path:
  that goes in Vite's `base`.
- **Vite `base`.** The [pipeline](#build-pipeline) knows it. The dev middleware,
  the links injected into the HTML and the URLs in feeds and prerendered
  markdown do not: paths are always at the root (`/sitemap.xml`,
  `/robots.txt`, `/manifest.webmanifest`, `/feed.xml`, ...).
