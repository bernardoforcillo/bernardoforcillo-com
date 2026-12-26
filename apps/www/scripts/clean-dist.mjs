import { rmSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');

// TanStack's sitemap plugin writes a pages.json sidecar when it is on. It is
// build metadata, not part of the site, and must not reach the container.
const artefacts = ['pages.json'];

for (const artefact of artefacts) {
  rmSync(path.join(root, 'dist', 'client', artefact), { force: true });
  console.log(`removed dist/client/${artefact}`);
}
