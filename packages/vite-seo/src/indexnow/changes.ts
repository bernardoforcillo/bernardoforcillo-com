/** What changed between two releases, by their hashes files. */
import { HASHES_FILE, type Hashes } from '../generate/hashes';

function isSite(value: unknown): value is string {
  if (typeof value !== 'string' || !URL.canParse(value)) return false;
  return /^https?:$/.test(new URL(value).protocol);
}

function isPages(value: unknown): value is Record<string, string> {
  if (typeof value !== 'object' || !value || Array.isArray(value)) return false;
  return Object.entries(value).every(
    ([key, hash]) => key.startsWith('/') && typeof hash === 'string',
  );
}

/** `from` names the source of `text` in the error. */
export function parseHashes(text: string, from: string): Hashes {
  let value: Partial<Record<keyof Hashes, unknown>> | null = null;
  try {
    value = JSON.parse(text);
  } catch {
    // Reported below.
  }
  if (
    value?.version === 1 &&
    value.algorithm === 'sha256' &&
    isSite(value.site) &&
    isPages(value.pages)
  )
    return value as Hashes;
  throw new Error(`vite-seo: ${from} is not a ${HASHES_FILE} of version 1`);
}

/** Absolute URLs, each list sorted. */
export type Changes = { added: string[]; changed: string[]; removed: string[] };

/** Both must be of the same `site`. */
export function compareHashes(previous: Hashes, current: Hashes): Changes {
  const { site, pages } = current;
  const before = previous.pages;
  const urls = (paths: string[]) => paths.map((path) => site + path).sort();
  const paths = Object.keys(pages);
  return {
    added: urls(paths.filter((path) => !(path in before))),
    changed: urls(
      paths.filter((path) => path in before && before[path] !== pages[path]),
    ),
    removed: urls(Object.keys(before).filter((path) => !(path in pages))),
  };
}
