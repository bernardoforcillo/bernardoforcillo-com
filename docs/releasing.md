# Releasing

## `@bernardoforcillo/vite-seo`

The [`release-vite-seo`](../.github/workflows/release-vite-seo.yaml) workflow
publishes to npm, with provenance, when a `vite-seo@v*` tag is pushed. It runs
the tests, builds the package, and checks the result with `test:dist-types` (its
types) and `test:dist` (its entries and command, without the TanStack and React
peers). It stops if the tagged commit is not on `main`, or if the tag does not
match the version in `package.json`.

### Before a release

| Condition | How | Who |
| --- | --- | --- |
| Tests, types and the packed package pass | The scripts `test`, `typecheck`, `build`, `test:dist-types` and `test:dist` of the package | agent |
| The tarball holds `bin`, `dist` with `tanstack.js`, `tanstack.browser.js` and `tanstack.d.ts`, `schema`, the readme, the changelog and the license, and no `src` | In `packages/vite-seo`: `pnpm pack --pack-destination <tmp>`, then `tar -tf` on the file | agent |
| The manifest schema is Amaro's, byte for byte | The command below | agent |
| `verify` is green | It runs only on pull requests to `main` and on `main` | owner opens the pull request |
| `## Unreleased` in the changelog becomes the version, and `package.json` gets it | In one commit | owner approves |
| The [trusted publisher](#trusted-publisher) and the `npm` environment are set up; [staged publishing](#staged-publishing) is approved after the tag | npmjs.com and the GitHub settings | owner |

To compare the schema, with a checkout of Amaro beside this repository:

```sh
git -C ../amaro show v0.6.0:addons/site/schema/site-manifest.v2.schema.json \
  | cmp - packages/vite-seo/schema/site-manifest.v2.schema.json
```

### Steps

1. Bump `version` in `packages/vite-seo/package.json`.
2. In the same commit, rename `## Unreleased` in `packages/vite-seo/changelog.md`
   to that version.
3. Merge into `main`.
4. Tag that commit and push the tag:

   ```sh
   git tag vite-seo@v0.2.0
   git push origin vite-seo@v0.2.0
   ```

5. Approve the release on npmjs.com (see [Staged publishing](#staged-publishing)).
   Until you do, the new version is not installable.

A published version cannot be overwritten: fix forward with a new one. To retry a
run that failed before publishing, re-run it, or run the workflow on the tag:
`gh workflow run release-vite-seo.yaml --ref vite-seo@v0.2.0`.

### Staged publishing

The package uses npm's staged publishing: `npm publish` submits the version for
review instead of releasing it. Open the package on npmjs.com, find the staged
version and approve it (2FA). Then check that `latest` moved:

```sh
npm view @bernardoforcillo/vite-seo dist-tags --prefer-online
```

On the first publish npm also creates a `0.0.0-stage` placeholder and points
`latest` at it until the real version is approved; installing then gives an
empty package. The placeholder stays in the version list afterwards; deprecate
it if you like:

```sh
npm deprecate @bernardoforcillo/vite-seo@0.0.0-stage "placeholder from staged publishing"
```

Right after a release, `npm install` can still fail with `ETARGET` because of
your local npm cache; add `--prefer-online`.

## One-time npm setup

The package publishes with [trusted publishing](https://docs.npmjs.com/trusted-publishers/):
npm accepts the identity of the workflow (OIDC), so no token is stored. You need
publish rights on the `@bernardoforcillo` scope.

### First publish

Done: 0.2.0 was published by hand on 2026-12-29. This section is kept for a new
package.

A trusted publisher is configured in the settings of a package, so the package
must exist first. Publish the first version in one of these two ways.

**With a temporary token, from CI (keeps provenance).**

1. On npmjs.com create a granular access token with read and write access to the
   `@bernardoforcillo` scope, "bypass 2FA" enabled and a short expiry. Classic
   "automation" tokens no longer exist.
2. Add it as the `NPM_TOKEN` secret of the GitHub repository:
   `gh secret set NPM_TOKEN`.
3. Push the tag, as above.

npm has announced that granular tokens stop publishing directly in January 2027
([access tokens](https://docs.npmjs.com/about-access-tokens)). After that, use
the other way.

**By hand, from your machine (no provenance for this version).**

Publish from a commit that is on `main`, with a clean working tree. `publishConfig`
asks for provenance, which npm can only produce in CI, so it must be turned off
here:

```sh
git switch main && git pull
npm login
pnpm --filter @bernardoforcillo/vite-seo build
cd packages/vite-seo
npm publish --access public --provenance=false
```

Then tag that same commit, to record what the version was built from:

```sh
git tag vite-seo@v0.2.0
git push origin vite-seo@v0.2.0
```

The tag starts the workflow, which cannot publish an existing version: cancel
that run (`gh run cancel`) or let it fail at the publish step. Do not re-run it;
nothing on npm changes either way. If no trusted publisher or `NPM_TOKEN` exists
yet, it fails with `ENEEDAUTH`, which is just as harmless.

Then approve the version (see [Staged publishing](#staged-publishing)).

### Trusted publisher

Once the package exists, open its settings on npmjs.com and, under "Trusted
Publisher", choose GitHub Actions:

| Field | Value |
| --- | --- |
| Organization or user | `bernardoforcillo` |
| Repository | `bernardoforcillo-com` |
| Workflow filename | `release-vite-seo.yaml` |
| Environment name | `npm` |
| Allowed actions | include `npm publish` |

Then delete the `NPM_TOKEN` secret (`gh secret delete NPM_TOKEN`) and revoke the
token. Without the secret the workflow publishes through OIDC, which needs
npm 11.5.1 or later (included in current Node 24).

## Amaro

[Amaro](https://github.com/bernardoforcillo/amaro) is a Go module, `addons/site`
included, so there is nothing to upload: tag `vX.Y.Z` on
`bernardoforcillo/amaro`, push the tag, and create the GitHub release.

```sh
git tag vX.Y.Z
git push origin vX.Y.Z
gh release create vX.Y.Z --generate-notes
```

Amaro owns the schema of `site-manifest.json`; `vite-seo` ships a byte-for-byte
copy. When a release changes it, copy it from the tag (or from a local checkout
of Amaro), then update the types and release `vite-seo`:

```sh
pnpm --filter @bernardoforcillo/vite-seo sync-schema \
  https://raw.githubusercontent.com/bernardoforcillo/amaro/v0.6.0/addons/site/schema/site-manifest.v2.schema.json
```
