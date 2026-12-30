/**
 * `vite-seo indexnow <dist>`: run after the deploy; tells search engines which
 * pages changed since the previous release.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { HASHES_FILE, type Hashes } from '../generate/hashes';
import { compareHashes, parseHashes } from '../indexnow/changes';
import { findKeys } from '../indexnow/key';
import {
  ENDPOINT,
  checkLiveKey,
  readPrevious,
  submitUrls,
} from '../indexnow/submit';

export const INDEXNOW_USAGE =
  'vite-seo indexnow <dist> --previous <url|file> [--endpoint <url>] [--dry-run]';

type IndexnowArgs = {
  dist: string;
  previous: string;
  endpoint: string;
  dryRun: boolean;
};

const isHttpUrl = (value: string) =>
  URL.canParse(value) && /^https?:$/.test(new URL(value).protocol);

/** The arguments, or undefined when they are wrong. */
function parse(args: string[]): IndexnowArgs | undefined {
  try {
    const { values, positionals } = parseArgs({
      args,
      allowPositionals: true,
      options: {
        previous: { type: 'string' },
        endpoint: { type: 'string', default: ENDPOINT },
        'dry-run': { type: 'boolean', default: false },
      },
    });
    const [dist, ...rest] = positionals;
    const { previous, endpoint, 'dry-run': dryRun } = values;
    // An empty `--previous` is a variable that is not set, not a first release.
    if (!dist || rest.length > 0 || !previous || !isHttpUrl(endpoint))
      return undefined;
    // Read as a file it would be missing, and each release the first one.
    if (previous.includes('://') && !isHttpUrl(previous)) return undefined;
    return { dist, previous, endpoint, dryRun };
  } catch {
    return undefined;
  }
}

/** The hashes and the key of a build; throws when it lacks either. */
async function readBuild(
  dist: string,
): Promise<{ current: Hashes; key: string }> {
  const file = join(dist, HASHES_FILE);
  const text = await readFile(file, 'utf8').catch((err: Error) => {
    throw new Error(`vite-seo indexnow: cannot read ${file}: ${err.message}`, {
      cause: err,
    });
  });
  const current = parseHashes(text, file);
  const [key, ...others] = await findKeys(dist);
  if (key === undefined)
    throw new Error(
      `vite-seo indexnow: no IndexNow key file in ${dist}: set the plugin option "indexnow"`,
    );
  if (others.length > 0)
    throw new Error(
      `vite-seo indexnow: ${dist} holds the files of several keys, leave one: ${[key, ...others].join(', ')}`,
    );
  return { current, key };
}

/**
 * Exit status: 0 done or nothing to do, 1 a request failed or was refused, 2
 * a wrong command line or a build that cannot be submitted.
 */
export async function indexnow(
  args: string[],
  log: (message: string) => void,
  print: (text: string) => void,
): Promise<number> {
  const parsed = parse(args);
  if (!parsed) {
    log(`usage: ${INDEXNOW_USAGE}`);
    return 2;
  }
  let build: Awaited<ReturnType<typeof readBuild>>;
  try {
    build = await readBuild(parsed.dist);
  } catch (err) {
    log((err as Error).message);
    return 2;
  }
  try {
    await submitChanges(parsed, build, log, print);
    return 0;
  } catch (err) {
    log((err as Error).message);
    return 1;
  }
}

async function submitChanges(
  { previous: source, endpoint, dryRun }: IndexnowArgs,
  { current, key }: { current: Hashes; key: string },
  log: (message: string) => void,
  print: (text: string) => void,
): Promise<void> {
  const { site } = current;
  const text = await readPrevious(source);
  if (text === undefined) {
    log(
      `vite-seo indexnow: no previous hashes at ${source}: nothing submitted (first release)`,
    );
    return;
  }
  const previous = parseHashes(text, source);
  if (previous.site !== site)
    throw new Error(
      `vite-seo indexnow: ${source} is of ${previous.site}, but this build is of ${site}`,
    );

  const { added, changed, removed } = compareHashes(previous, current);
  const kinds = new Map([
    ...added.map((url) => [url, 'added'] as const),
    ...changed.map((url) => [url, 'changed'] as const),
    ...removed.map((url) => [url, 'removed'] as const),
  ]);
  const urls = [...kinds.keys()].sort();
  if (urls.length === 0) {
    log(
      'vite-seo indexnow: no page changed. If this build is already live, --previous must be the hashes saved before the deploy',
    );
    return;
  }
  if (dryRun) {
    print(urls.map((url) => `${kinds.get(url)} ${url}\n`).join(''));
    return;
  }

  await checkLiveKey(site, key);
  const { pending } = await submitUrls({ site, key, urls, endpoint });
  log(
    `vite-seo indexnow: submitted ${urls.length} URL(s): ${added.length} added, ${changed.length} changed, ${removed.length} removed${pending ? ' (key validation pending)' : ''}`,
  );
}
