# @bernardoforcillo/vite-seo

## Unreleased

### Breaking (0.x)

- `seo-routes.json` is no longer emitted. It is replaced by `site-manifest.json` (version 2).
- With `siteUrl` set, the build no longer emits `sitemap.xml`. To migrate, run `vite-seo finalize <dist>` after the build (it writes `site-manifest.json` and `sitemap.xml`), or set `manifest: false` to keep the previous `sitemap.xml`.
- With `siteUrl` set, a `lastModified` in `sitemap.ts` must be a `Date`, `YYYY-MM-DD` or an RFC 3339 date-time. Other W3C forms (`2026`, `2026-01`, `2026-01-01T10:00Z`) now fail the build.

### Minor Changes

- Add the `manifest` option. With `siteUrl` set, the build writes the site manifest inputs to `.vite-seo/manifest-inputs.json` in the client output.
- Add the `vite-seo finalize <dist>` command: writes `site-manifest.json` and `sitemap.xml` (indexable pages only), precompresses text files to `.br` and `.gz`, and removes `.vite-seo/`. Run it after the whole build. It fails if `sitemap.xml` is already there: turn off other generators, such as TanStack Start's `sitemap.enabled`.

### Patch Changes

- Prerender static routes nested under pathless layouts.

## 0.1.0

### Minor Changes

- 1bc6fab: Generate `sitemap.xml`, `robots.txt` and `manifest.webmanifest` from `sitemap.ts`, `robots.ts` and `manifest.ts` convention files.
- 1bc6fab: Load markdown content and generate RSS, Atom and JSON feeds, `llms.txt`, `llms-full.txt`, prerendered markdown and a `.md` file per page.
- 1bc6fab: Emit JSON-LD as a single `@graph` merged by `@id`, add typed schema.org nodes and give the JSON-LD helpers an optional `id`.
- 1bc6fab: Add a Next-style Metadata API, `defineSeo` and `seo()`, that builds the TanStack Router `head` from site defaults and per-page metadata.
- 1bc6fab: Emit `seo-routes.json` with the static route heads and ship a JSON Schema describing it.
