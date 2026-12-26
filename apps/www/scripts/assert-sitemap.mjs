import { readFileSync } from 'node:fs';
import path from 'node:path';

// Runs after the build, against the sitemap that actually ships. It guards the
// two regressions that made the old one useless to crawlers: a sitemap written
// by the framework (every <lastmod> the build day, `#fragment` URLs from
// crawlLinks) overwriting the one src/sitemap.ts generates.

const root = path.resolve(import.meta.dirname, '..');
const file = path.join(root, 'dist', 'client', 'sitemap.xml');
const xml = readFileSync(file, 'utf8');

const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
const lastmods = [...xml.matchAll(/<lastmod>([^<]*)<\/lastmod>/g)].map(
  (m) => m[1],
);

const failures = [];

if (locs.length === 0) failures.push('no <loc> entries');
for (const loc of locs.filter((l) => l.includes('#'))) {
  failures.push(`fragment URL ${loc}`);
}
if (new Set(locs).size !== locs.length) failures.push('duplicate <loc>');
if (lastmods.length > 1 && new Set(lastmods).size === 1) {
  failures.push(`every <lastmod> is ${lastmods[0]}: a build date, not content`);
}
if (xml.includes('TanStack Start')) {
  failures.push('written by the framework sitemap, not src/sitemap.ts');
}
for (const thin of ['/blog/engineering/hello-world', '/notes/first-note']) {
  if (locs.some((l) => new URL(l).pathname === thin)) {
    failures.push(`noindex page ${thin} is listed`);
  }
}
for (const required of [
  '/',
  '/about',
  '/blog',
  '/blog/compliance',
  '/blog/security',
  '/blog/engineering',
]) {
  if (!locs.some((l) => new URL(l).pathname === required)) {
    failures.push(`${required} is missing`);
  }
}

if (failures.length > 0) {
  for (const failure of failures) console.error(`FAIL sitemap.xml: ${failure}`);
  process.exit(1);
}

console.log(
  `OK sitemap.xml: ${locs.length} urls, ${new Set(lastmods).size} distinct lastmod dates`,
);
