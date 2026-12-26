# Bernardo Forcillo's Personal website

The repository contains the source code of the Bernardo Forcillo's personal
website. It is a TanStack Start app built with Vite and styled with Tailwind
CSS, prerendered at build time to static HTML and served from Cloud Run.

## How it is served

The site is built into a container image (`apps/www/Dockerfile`) that runs
`apps/www/server`, a Go server built on Amaro's `addons/vite`. It serves the
build as its `site-manifest.json` describes, and also answers `/config.js` and
`/healthz`. The image runs on Cloud Run with Cloud DNS in front, all
described in `infrastructure/`.

## Design system

Shared UI lives in `packages/components/src`: `primitives` holds utilities,
`atoms` the smallest reusable pieces, `molecules` composed elements, and
`organisms` larger sections. Button variants use CVA and `cn`; interactive
controls use React Aria, with Motion for navigation transitions. The website's
`templates` connect these components to its routing and content. Theme tokens
are exported from the shared package alongside the components.

## Deploying

Cloud Build builds the image, pushes it to Artifact Registry and rolls it out to
Cloud Run (`infrastructure/cloudbuild.yaml`). The trigger is defined in
`infrastructure/terraform/main.tf` and only fires on image-relevant paths.

Locally:

```bash
pnpm build:web
```

## The container and Kubernetes manifests

`apps/www/Dockerfile` and `apps/www/server` are what production runs;
`kubernetes/` holds the older manifests, still covered by `verify.yaml`. Cloud
Build builds and pushes the image, see `infrastructure/`.

```bash
podman build -t bernardoforcillo/bernardoforcillo-com:dev -f=apps/www/Dockerfile .
```

```bash
podman run --rm -it -p 3080:3080 --network=host localhost/bernardoforcillo/bernardoforcillo-com:dev
```

## License

This project is licensed under the GNU Affero General Public license. See the
license.md file for more details.
