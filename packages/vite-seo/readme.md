# @bernardoforcillo/vite-seo

Next.js-style Metadata API for TanStack Router and Vite: describe the title,
Open Graph, Twitter, canonical and JSON-LD of a page and get the `head` for your
route. A Vite plugin generates `sitemap.xml`, `robots.txt`,
`manifest.webmanifest`, RSS/Atom/JSON feeds, `llms.txt` / `llms-full.txt` and a
markdown version of every page. After the build, `vite-seo finalize` writes a
[site manifest](#site-manifest) (`site-manifest.json`) and `sitemap.xml` for the
Go server [`amaro/addons/site`](https://github.com/bernardoforcillo/amaro/tree/v0.6.0/addons/site).

## Installation

```sh
pnpm add @bernardoforcillo/vite-seo
```

`@tanstack/react-router` (^1) is a peer dependency. `vite` (>=6) is only needed
for the plugin (`@bernardoforcillo/vite-seo/vite`) and is optional. `react` and
`react-dom` (^19) are optional peers, used only by the markdown prerender (see
[Markdown prerender](#markdown-prerender)).

## Usage

Create a single instance with `defineSeo`, passing the site-wide default
metadata. It returns `rootHead` and `seo`.

```ts
// src/seo.ts
import { defineSeo } from "@bernardoforcillo/vite-seo";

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

### Title and template

`title` accepts a string or `{ default, template, absolute }`.

- A string in the page (`title: "About us"`) is inserted into the site
  `template`: `"%s | My site"` produces `About us | My site`.
- `default` is the title used when the page does not define one.
- `absolute` ignores the template.

### JSON-LD

Pass schema.org nodes with `jsonLd`. JSON-LD is emitted **as a single
`@graph`**: the site nodes (in `defineSeo`) and the page nodes (in `seo(...)`)
end up in one `<script type="application/ld+json">`, site nodes first. A single
node still produces a `@graph`.

```tsx
import { defineSeo, article, webSite } from "@bernardoforcillo/vite-seo";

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
- **Helpers**: `article`, `product`, `faqPage`, `breadcrumbList`,
  `organization` and `webSite`. They accept an optional `id`, emitted as `@id`
  (right after `@type`) only when present; for `faqPage` and `breadcrumbList`
  it is the second argument: `faqPage(items, "https://example.com/faq#faq")`.
- The serializer escapes `<` so the output is safe inside a `<script>`.

#### schema.org types

Types are exported as types only (no runtime code):
`import type { Schema, Thing } from "@bernardoforcillo/vite-seo"`, for example
`const post: Schema.Article = { "@type": "Article", headline: "..." }`.

Known limit: to keep old object literals compiling
(`{ "@type": "Article", headline: "x" }`), `JsonLdObject` also accepts a generic
record, so the compiler does **not** reject properties with the wrong type (for
example `headline: 5`). The schema.org types are there for autocompletion.

### `cache` directive

`cache: { revalidate: 60 }` or `cache: false` is reserved: it is reported in the
result of `head()` (`head.cache`), but TanStack Router drops unknown keys on the
server path, and the [site manifest](#site-manifest) does not carry it. It has no
effect on HTTP caching.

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
| `siteUrl` | none | Site origin, for example `https://example.com`. Used for the automatic `Sitemap:` line in `robots.txt` and to absolutise URLs in feeds, `llms.txt` and prerendered links. It must be an origin (no path). `metadataBase` is not read at build time. |
| `routeTree` | `src/routeTree.gen.ts` if it exists | Module exporting `routeTree`, relative to the Vite root or absolute. |
| `content` | none | `{ dir, baseUrl? }`: folder of markdown files, see [Content](#content). |
| `manifest` | on when `siteUrl` is set | `false` or the options of the [site manifest](#site-manifest). Not to be confused with `manifest.ts`, the web app manifest. |
| `markdown.prerender` | on when a route tree exists | `false`, `true` or `{ createRouter?, strict? }`, see [Markdown prerender](#markdown-prerender). |

In dev, generated files are served by a middleware; in a build they are emitted
as assets.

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

With `siteUrl` set and `manifest` not `false`, the build does not emit
`sitemap.xml`: [`vite-seo finalize`](#site-manifest) writes it, and `sitemap.ts`
only adds details to the pages found in the build. In `vite dev`, and with
`manifest: false`, `sitemap.xml` is what `sitemap.ts` returns.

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

`llms-full.txt` is emitted when `llms.ts` exists **and** there is at least one
content entry or prerendered page. It contains, for each entry, `# title`, the
absolute URL and the markdown body, separated by `---`: content entries first
(non-draft, date descending), then prerendered pages not covered by content.

### The context argument

A convention function receives one argument (`ConventionContext`):

| Field | Meaning |
| --- | --- |
| `content` | Entries read from the `content` folder (empty without the option). |
| `pages` | Pages obtained from the markdown prerender (empty if it is off or skipped). Same shape as `content`; `file` is `prerender:<url>`. |
| `siteUrl` | The `siteUrl` option, when set. |

This applies to `sitemap.ts`, `robots.ts`, `manifest.ts`, `feed.ts` and
`llms.ts`. Values that are not functions receive nothing. Feeds usually use
`content` only: site pages are not feed entries.

## Markdown prerender

With a route tree (`src/routeTree.gen.ts` or `routeTree`), the plugin renders
every **static** route to HTML, converts it to markdown and emits it as a
`.md` file, which agents and crawlers can read next to the page. It is **on by
default**; turn it off with `markdown: { prerender: false }`.

```ts
viteSeo({
  siteUrl: "https://example.com",
  markdown: {
    prerender: {
      // module exporting createRouter(): your real router (with context/providers)
      createRouter: "src/router.tsx",
      // fail the build on the first route that cannot be prerendered
      strict: true,
    },
  },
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

### Per-page `.md` files

For every content entry and prerendered page the plugin emits a markdown file in
the build output: `/` is `index.md`, `/about` is `about.md`, and an entry
coming from an `index.md` source is `<url>/index.md`. Each file starts with
generated frontmatter (`title`, `url`, and `description` / `date` when present)
followed by the body. A `.md` that would overwrite a generated file (`feed.xml`,
`llms.txt`, `sitemap.xml`, ...) fails the build; so does two
entries mapping to the same file.

`amaro/addons/site` serves them at their direct URL (`/blog/hello.md`), with a
`Link: <...>; rel="canonical"` header pointing back to the page. It does not
negotiate them through `Accept: text/markdown`.

## Site manifest

`site-manifest.json` (version 2) lists every page of the build with its file,
whether it is indexable, its canonical URL, `lastmod` and markdown alternate,
plus the redirects. [`amaro/addons/site`](https://github.com/bernardoforcillo/amaro/tree/v0.6.0/addons/site)
serves a build from it. It needs `siteUrl` and is written in two steps:

1. `vite build` saves what only the build knows (routes, `sitemap.ts`,
   redirects) to `.vite-seo/manifest-inputs.json` in the client output.
2. `vite-seo finalize <dist>` reads the finished files, writes
   `site-manifest.json` and `sitemap.xml`, precompresses text files to `.br` and
   `.gz`, and removes `.vite-seo/`.

Run `finalize` **last**, after everything that writes or changes files in the
client output (prerender, image generation, cleanup):

```json
{
  "scripts": {
    "build": "vite build && vite-seo finalize dist/client"
  }
}
```

Only `finalize` may write `sitemap.xml`: it fails if the file is already there.
With TanStack Start, set `sitemap.enabled` to `false`, and remove any
`public/sitemap.xml` or script that generates one:

```ts
tanstackStart({
  prerender: { enabled: true, crawlLinks: true },
  sitemap: { enabled: false },
});
```

Never deploy a build on which `finalize` did not run: `.vite-seo/` would still be
in it.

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

`manifest: false` turns the manifest off; the build then emits `sitemap.xml`
itself.

### What ends up in it

- The pages are the `index.html` files of the build, so every page must be
  prerendered. Route templates with no page are left out, with a warning.
- A page with `noindex` is `index: false` and stays out of `sitemap.xml`.
- `lastmod` comes from `sitemap.ts`; else, for a page with pages under it, the
  latest of their dates; else `staticLastmod`; else there is none. It is never
  the build date.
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
its readiness for AI search. Run it after `finalize`:

```sh
vite-seo finalize dist/client && vite-seo check dist/client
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

## Route tree

The `routeTree` option names the module exporting `routeTree`, relative to the
Vite root or absolute (default `src/routeTree.gen.ts`, if it exists):

```ts
viteSeo({ routeTree: "src/routeTree.gen.ts" });
```

If the module fails to load or does not export `routeTree`, the build fails with
an error naming the file.

## Differences from Next

`seo` is bound to the instance created by `defineSeo`: it inherits the site
defaults from there, with no global state. You can have several independent
instances.

## Known limits

- **`alternates` per page only.** `canonical` and `languages` are declared in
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
- **`siteUrl` must be an origin** (`https://example.com`), not a URL with a path.
- **Vite `base`.** The dev middleware and the links injected into the HTML
  ignore Vite's `base` option: paths are always at the root (`/sitemap.xml`,
  `/robots.txt`, `/manifest.webmanifest`, `/feed.xml`, ...).
- **Content collisions.** The plugin does not check collisions between `.md`
  outputs and other files already in `dist`.
