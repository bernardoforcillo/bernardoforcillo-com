import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanDist } from './clean-dist.mjs';

let dist;

beforeEach(() => {
  dist = mkdtempSync(path.join(tmpdir(), 'clean-dist-'));
});

afterEach(() => {
  rmSync(dist, { recursive: true, force: true });
});

describe('cleanDist', () => {
  // The server would answer /404.md with 200 and no noindex: it is not a
  // route, so nothing marks it.
  it('removes the markdown twin of the 404 page and the pages sidecar', () => {
    for (const file of ['404.md', 'pages.json', 'about.md']) {
      writeFileSync(path.join(dist, file), 'x');
    }

    cleanDist(dist);

    expect(existsSync(path.join(dist, '404.md'))).toBe(false);
    expect(existsSync(path.join(dist, 'pages.json'))).toBe(false);
    expect(existsSync(path.join(dist, 'about.md'))).toBe(true);
  });
});
