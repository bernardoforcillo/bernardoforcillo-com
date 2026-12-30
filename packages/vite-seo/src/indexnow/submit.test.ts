import { type Server, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { checkLiveKey, readPrevious, submitUrls } from './submit';

const key = 'test-key-1234';
let server: Server | undefined;

afterEach(async () => {
  server?.closeAllConnections();
  await new Promise((done) => (server ? server.close(done) : done(undefined)));
  server = undefined;
});

/** A server that never answers, or only begins to; gives its origin. */
async function silent(starts = false): Promise<string> {
  const listening = createServer((_, res) => {
    if (starts) res.writeHead(200).write('{');
  });
  server = listening;
  await new Promise<void>((done) => listening.listen(0, '127.0.0.1', done));
  return `http://127.0.0.1:${(listening.address() as AddressInfo).port}`;
}

/** The three functions that use the network, as calls on a server. */
const calls: Record<string, (origin: string) => Promise<unknown>> = {
  readPrevious: (origin) => readPrevious(`${origin}/old.json`, 50),
  checkLiveKey: (origin) => checkLiveKey(origin, key, 50),
  submitUrls: (origin) =>
    submitUrls({
      site: origin,
      key,
      urls: [`${origin}/`],
      endpoint: `${origin}/indexnow`,
      timeoutMs: 50,
    }),
};
const targets: Record<string, string> = {
  readPrevious: '/old.json',
  checkLiveKey: `/${key}.txt`,
  submitUrls: '/indexnow',
};

describe.each(Object.keys(calls))('%s', (name) => {
  const call = calls[name] as (origin: string) => Promise<unknown>;

  it('gives up after the timeout', async () => {
    const origin = await silent();
    const error = await call(origin).catch((err: Error) => err.message);
    expect(error).toContain(`vite-seo indexnow: ${origin}${targets[name]}`);
    expect(error).toContain('no answer within 50 ms');
  });

  it('a refused connection names the URL', async () => {
    const origin = await silent();
    await new Promise((done) => server?.close(done));
    server = undefined;
    const error = await call(origin).catch((err: Error) => err.message);
    expect(error).toContain(`vite-seo indexnow: ${origin}${targets[name]}`);
    expect(error).toContain('ECONNREFUSED');
  });
});

it('gives up on a body that never ends', async () => {
  const origin = await silent(true);
  await expect(calls.readPrevious?.(origin)).rejects.toThrow(
    'no answer within 50 ms',
  );
});
