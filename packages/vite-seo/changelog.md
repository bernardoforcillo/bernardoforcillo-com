# @bernardoforcillo/vite-seo

## Unreleased

### Minor Changes

- Add the `vite-seo check <dist>` command: it reports SEO and AI-search problems of the built site, as text, JSON or SARIF, and exits 1 on errors. Errors are kept for broken output: unparseable JSON-LD, broken internal links, wrong canonicals, hreflang errors and a noindexed home page or site. Severities can be changed per rule with `--rule`.
- Export `loadSite`, `checkSite`, `ALL_RULES`, `formatText`, `formatJson` and `formatSarif`, with the `CheckConfig`, `Report` and `Finding` types, from `@bernardoforcillo/vite-seo/vite`.

## 0.2.1

### Patch Changes

- No changes to the package. First version published from CI through npm trusted publishing, with a provenance attestation that links it to the commit it was built from.

## 0.2.0

First release on npm.

### Breaking (0.x)

- `seo-routes.json` and its JSON Schema (`schema/seo-routes.schema.json`) are removed. They are replaced by `site-manifest.json` (version 2), served by `amaro/addons/site`. The `cache` directive, which only `seo-routes.json` carried, now has no effect.
- With `siteUrl` set, the build no longer emits `sitemap.xml`: `vite-seo finalize <dist>` writes it, and lists only the indexable pages of the build. To migrate, run `finalize` after the build, or set `manifest: false` to keep the previous `sitemap.xml`.
- `finalize` fails if `sitemap.xml` is already in the build. Turn off other generators, such as TanStack Start's `sitemap.enabled`.
- With `siteUrl` set, a `lastModified` in `sitemap.ts` must be a `Date`, `YYYY-MM-DD` or an RFC 3339 date-time. Other W3C forms (`2026`, `2026-01`, `2026-01-01T10:00Z`) now fail the build.

### Minor Changes

- Add the `manifest` option (trailing slash, alias hosts, redirects, `staticLastmod`, `notFound`, precompression). With `siteUrl` set, the build writes the site manifest inputs to `.vite-seo/manifest-inputs.json` in the client output.
- Add the `vite-seo finalize <dist>` command: writes `site-manifest.json` and `sitemap.xml`, precompresses text files to `.br` and `.gz`, and removes `.vite-seo/`. Run it after the whole build.
- Ship `schema/site-manifest.v2.schema.json` in the package.

### Patch Changes

- Prerender static routes nested under pathless layouts.

## 0.1.0

### Minor Changes

- 1bc6fab: Generate `sitemap.xml`, `robots.txt` and `manifest.webmanifest` from `sitemap.ts`, `robots.ts` and `manifest.ts` convention files.
- 1bc6fab: Load markdown content and generate RSS, Atom and JSON feeds, `llms.txt`, `llms-full.txt`, prerendered markdown and a `.md` file per page.
- 1bc6fab: Emit JSON-LD as a single `@graph` merged by `@id`, add typed schema.org nodes and give the JSON-LD helpers an optional `id`.
- 1bc6fab: Add a Next-style Metadata API, `defineSeo` and `seo()`, that builds the TanStack Router `head` from site defaults and per-page metadata.
- 1bc6fab: Emit `seo-routes.json` with the static route heads and ship a JSON Schema describing it.
