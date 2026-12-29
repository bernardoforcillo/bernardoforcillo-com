import { rmSync } from 'node:fs';
import path from 'node:path';

const artefacts = [
  // TanStack's sitemap plugin writes a pages.json sidecar when it is on. It is
  // build metadata, not part of the site, and must not reach the container.
  'pages.json',
  // vite-seo writes a markdown twin for every prerendered page. The 404 page is
  // not a route of the manifest, so its twin would be served with 200 and
  // without noindex.
  '404.md',
];

/** Removes from a client build what must not be served. */
export const cleanDist = (dist) => {
  for (const artefact of artefacts) {
    rmSync(path.join(dist, artefact), { force: true });
    console.log(`removed dist/client/${artefact}`);
  }
};

if (import.meta.filename === process.argv[1]) {
  cleanDist(path.resolve(import.meta.dirname, '..', 'dist', 'client'));
}
