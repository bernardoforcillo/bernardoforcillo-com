import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const root = path.resolve(import.meta.dirname, '../dist/client');
const assets = path.join(root, 'assets');
// Baseline: roughly 861 KiB total compressed JavaScript in December 2026.
// This limits regressions in the complete build, including lazy chunks.
const javascriptBudget = 950 * 1024;
const javascriptBytes = readdirSync(assets)
  .filter((name) => name.endsWith('.js'))
  .reduce(
    (sum, name) => sum + gzipSync(readFileSync(path.join(assets, name))).length,
    0,
  );
if (javascriptBytes > javascriptBudget) {
  console.error(
    `Compressed JavaScript: ${javascriptBytes} bytes exceeds ${javascriptBudget}`,
  );
  process.exitCode = 1;
}

const broken = new Set();
const pages = readdirSync(root, { recursive: true }).filter((name) =>
  name.endsWith('.html'),
);
for (const page of pages) {
  const html = readFileSync(path.join(root, page), 'utf8');
  for (const match of html.matchAll(
    /<a\b[^>]*\bhref="(\/(?!\/)[^"#?]*)(?:[?#][^"]*)?"/g,
  )) {
    const target = path.join(root, match[1].slice(1));
    if (!existsSync(target) && !existsSync(path.join(target, 'index.html'))) {
      broken.add(`${page}: ${match[1]}`);
    }
  }
}
if (broken.size) {
  console.error([...broken].join('\n'));
  process.exitCode = 1;
}
console.log(
  `Checked ${pages.length} pages, ${javascriptBytes} compressed JavaScript bytes, ${broken.size} broken internal links.`,
);
