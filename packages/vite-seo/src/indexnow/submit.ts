/** All that `vite-seo` does over the network. No code of the build uses it. */
import { readFile } from 'node:fs/promises';
import { keyFile } from './key';

export const ENDPOINT = 'https://api.indexnow.org/indexnow';
/** The protocol takes no more in one request. */
export const MAX_URLS = 10_000;
const TIMEOUT_MS = 15_000;

/** What the protocol says of a refusal. */
const MEANINGS: Record<number, string> = {
  400: 'bad format',
  403: 'key not valid',
  422: 'URLs not of the host, or key mismatch',
  429: 'too many requests',
};

/** Why a request failed; `fetch` itself only says that it did. */
function reason(err: unknown, timeoutMs: number): string {
  if (!(err instanceof Error)) return String(err);
  if (err.name === 'TimeoutError') return `no answer within ${timeoutMs} ms`;
  const cause = err.cause as NodeJS.ErrnoException | undefined;
  return cause?.message || cause?.code || err.message;
}

/** The answer to a GET, read whole: the timeout is for the body too. */
async function get(
  url: string,
  timeoutMs: number,
): Promise<{ status: number; body: string }> {
  const signal = AbortSignal.timeout(timeoutMs);
  const answer = await fetch(url, { signal });
  return { status: answer.status, body: await answer.text() };
}

/** The previous hashes file; undefined when there is none, or an empty one. */
export async function readPrevious(
  source: string,
  timeoutMs = TIMEOUT_MS,
): Promise<string | undefined> {
  if (!/^https?:\/\//i.test(source)) {
    try {
      const text = await readFile(source, 'utf8');
      return text.trim() ? text : undefined;
    } catch (err) {
      const { code, message } = err as NodeJS.ErrnoException;
      if (code === 'ENOENT') return undefined;
      throw new Error(`vite-seo indexnow: cannot read ${source}: ${message}`, {
        cause: err,
      });
    }
  }
  const { status, body } = await get(source, timeoutMs).catch((err) => {
    throw new Error(`vite-seo indexnow: ${source}: ${reason(err, timeoutMs)}`, {
      cause: err,
    });
  });
  if (status === 404 || status === 410) return undefined;
  if (status !== 200)
    throw new Error(`vite-seo indexnow: ${source} answered ${status}`);
  return body;
}

/** Fails unless the site serves the key file: a 202 would hide its absence. */
export async function checkLiveKey(
  site: string,
  key: string,
  timeoutMs = TIMEOUT_MS,
): Promise<void> {
  const url = `${site}/${keyFile(key)}`;
  let problem: string;
  try {
    const { status, body } = await get(url, timeoutMs);
    if (status === 200 && body.trim() === key) return;
    problem = status === 200 ? 'other content' : String(status);
  } catch (err) {
    problem = reason(err, timeoutMs);
  }
  throw new Error(
    `vite-seo indexnow: ${url} does not serve the key (${problem}): deploy the build first`,
  );
}

/** `pending`: some answer was 202, the key is still to be validated. */
export async function submitUrls(args: {
  site: string;
  key: string;
  urls: string[];
  endpoint: string;
  timeoutMs?: number;
}): Promise<{ pending: boolean }> {
  const { site, key, urls, endpoint, timeoutMs = TIMEOUT_MS } = args;
  let pending = false;
  for (let done = 0; done < urls.length; done += MAX_URLS) {
    const progress = `${done} of ${urls.length} URL(s) submitted`;
    const answer = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: new URL(site).host,
        key,
        keyLocation: `${site}/${keyFile(key)}`,
        urlList: urls.slice(done, done + MAX_URLS),
      }),
      // Followed, a 301 would become a GET, whose 200 says nothing.
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    }).catch((err) => {
      throw new Error(
        `vite-seo indexnow: ${endpoint}: ${reason(err, timeoutMs)}; ${progress}`,
        { cause: err },
      );
    });
    // The status is the whole answer.
    await answer.body?.cancel().catch(() => {});
    const { status } = answer;
    if (status === 202) pending = true;
    else if (status !== 200) {
      const meaning =
        status >= 300 && status < 400
          ? 'a redirect: pass the final URL as --endpoint'
          : (MEANINGS[status] ?? 'unexpected');
      const retry = status === 429 && answer.headers.get('retry-after');
      throw new Error(
        `vite-seo indexnow: ${endpoint} answered ${status} (${meaning}); ${progress}${retry ? `; retry after ${retry}` : ''}`,
      );
    }
  }
  return { pending };
}
