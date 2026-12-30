import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { type IncomingHttpHeaders, type Server, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { run } from './cli';
import { INDEXNOW_USAGE } from './indexnow';

const key = 'test-key-1234';
type Answer = {
  status?: number;
  headers?: Record<string, string>;
  body?: string;
};
type Post = {
  headers: IncomingHttpHeaders;
  body: { host: string; key: string; keyLocation: string; urlList: string[] };
};

let server: Server;
let origin: string;
let dist: string;
/** What the server answers, by path; the rest is a 404. */
let answers: Record<string, Answer>;
/** The answers to the submissions, one each; then 200. */
let replies: Answer[];
let requests: string[];
let posts: Post[];
let messages: string[];
let printed: string[];

beforeEach(async () => {
  replies = [];
  requests = [];
  posts = [];
  messages = [];
  printed = [];
  server = createServer(async (req, res) => {
    requests.push(`${req.method} ${req.url}`);
    let text = '';
    for await (const chunk of req) text += chunk;
    let answer = answers[req.url ?? ''] ?? { status: 404 };
    if (req.method === 'POST' && req.url === '/indexnow') {
      posts.push({ headers: req.headers, body: JSON.parse(text) });
      answer = replies.shift() ?? {};
    }
    res.writeHead(answer.status ?? 200, answer.headers).end(answer.body);
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  answers = { [`/${key}.txt`]: { body: key } };
  dist = await mkdtemp(join(tmpdir(), 'vite-seo-indexnow-'));
  await writeFile(join(dist, `${key}.txt`), key);
});

afterEach(async () => {
  server.closeAllConnections();
  await new Promise((done) => server.close(done));
  await rm(dist, { recursive: true, force: true });
});

const hashes = (pages: Record<string, string>, site = origin) =>
  JSON.stringify({ version: 1, site, algorithm: 'sha256', pages });

/** Writes the hashes of the build, and serves those of the previous one. */
async function release(
  previous: Record<string, string>,
  current: Record<string, string>,
  base = '',
) {
  const site = origin + base;
  answers['/old.json'] = { body: hashes(previous, site) };
  await writeFile(join(dist, 'vite-seo.hashes.json'), hashes(current, site));
}

const call = (args: string[]) =>
  run(
    ['indexnow', ...args],
    (message) => messages.push(message),
    (text) => printed.push(text),
  );
const submit = (previous = `${origin}/old.json`, ...more: string[]) =>
  call([
    dist,
    '--previous',
    previous,
    '--endpoint',
    `${origin}/indexnow`,
    ...more,
  ]);
const said = () => messages.join('\n');

const BEFORE = { '/a': '1', '/b': '1', '/c': '1' };
const AFTER = { '/a': '1', '/b': '2', '/d': '1' };

describe('vite-seo indexnow', () => {
  it('submits added, changed and removed URLs', async () => {
    await release(BEFORE, AFTER);
    expect(await submit()).toBe(0);
    expect(posts).toHaveLength(1);
    expect(posts[0]?.headers['content-type']).toBe(
      'application/json; charset=utf-8',
    );
    expect(posts[0]?.body).toEqual({
      host: new URL(origin).host,
      key,
      keyLocation: `${origin}/${key}.txt`,
      urlList: [`${origin}/b`, `${origin}/c`, `${origin}/d`],
    });
    expect(messages).toEqual([
      'vite-seo indexnow: submitted 3 URL(s): 1 added, 1 changed, 1 removed',
    ]);
    expect(printed).toEqual([]);
  });

  it('submits under a base', async () => {
    await release(BEFORE, AFTER, '/repo');
    answers = {
      '/old.json': answers['/old.json'] as Answer,
      [`/repo/${key}.txt`]: { body: key },
    };
    expect(await submit()).toBe(0);
    expect(requests).toContain(`GET /repo/${key}.txt`);
    expect(posts[0]?.body).toEqual({
      host: new URL(origin).host,
      key,
      keyLocation: `${origin}/repo/${key}.txt`,
      urlList: ['b', 'c', 'd'].map((page) => `${origin}/repo/${page}`),
    });
  });

  it('reads the previous hashes from a file', async () => {
    await release(BEFORE, AFTER);
    const file = join(dist, 'previous.json');
    await writeFile(file, hashes(BEFORE));
    expect(await submit(file)).toBe(0);
    expect(posts[0]?.body.urlList).toHaveLength(3);
    expect(requests).not.toContain('GET /old.json');
  });

  it('a first release submits nothing', async () => {
    await release({}, AFTER);
    answers['/gone.json'] = { status: 410 };
    const empty = join(dist, 'empty.json');
    await writeFile(empty, '');
    for (const source of [
      `${origin}/missing.json`,
      `${origin}/gone.json`,
      join(dist, 'missing.json'),
      empty,
    ]) {
      messages = [];
      expect(await submit(source)).toBe(0);
      expect(messages).toEqual([
        `vite-seo indexnow: no previous hashes at ${source}: nothing submitted (first release)`,
      ]);
    }
    expect(posts).toEqual([]);
  });

  it('equal hashes submit nothing and explain why', async () => {
    await release(AFTER, AFTER);
    expect(await submit()).toBe(0);
    expect(messages).toEqual([
      'vite-seo indexnow: no page changed. If this build is already live, --previous must be the hashes saved before the deploy',
    ]);
    expect(posts).toEqual([]);
  });

  it('an HTML answer is not a hashes file', async () => {
    await release(BEFORE, AFTER);
    for (const [answer, message] of [
      [
        { body: '<!doctype html><title>Home</title>' },
        'is not a vite-seo.hashes.json',
      ],
      [{ body: '' }, 'is not a vite-seo.hashes.json'],
      [{ status: 500 }, 'answered 500'],
    ] as [Answer, string][]) {
      messages = [];
      answers['/old.json'] = answer;
      expect(await submit()).toBe(1);
      expect(said()).toContain(`${origin}/old.json`);
      expect(said()).toContain(message);
    }
    // A folder is no first release either.
    expect(await submit(dist)).toBe(1);
    expect(posts).toEqual([]);
  });

  it('refuses the hashes of another site', async () => {
    await release(BEFORE, AFTER);
    answers['/old.json'] = { body: hashes(BEFORE, 'https://other.example') };
    expect(await submit()).toBe(1);
    expect(said()).toContain('https://other.example');
    expect(said()).toContain(origin);
    expect(posts).toEqual([]);
  });

  it('--dry-run prints the changes and sends nothing', async () => {
    await release(BEFORE, AFTER);
    expect(await submit(undefined, '--dry-run')).toBe(0);
    expect(printed.join('')).toBe(
      `changed ${origin}/b\nremoved ${origin}/c\nadded ${origin}/d\n`,
    );
    expect(requests).toEqual(['GET /old.json']);
  });

  it('stops when the key is not live', async () => {
    await release(BEFORE, AFTER);
    delete answers[`/${key}.txt`];
    expect(await submit()).toBe(1);
    expect(messages).toEqual([
      `vite-seo indexnow: ${origin}/${key}.txt does not serve the key (404): deploy the build first`,
    ]);
    expect(posts).toEqual([]);
  });

  it('follows a moved key file', async () => {
    await release(BEFORE, AFTER);
    answers[`/${key}.txt`] = { status: 302, headers: { location: '/moved' } };
    answers['/moved'] = { body: `${key}\n` };
    expect(await submit()).toBe(0);
    expect(posts).toHaveLength(1);
    answers['/moved'] = { body: '<!doctype html>' };
    expect(await submit()).toBe(1);
    expect(said()).toContain('deploy the build first');
    expect(posts).toHaveLength(1);
  });

  const many = (count: number) =>
    Object.fromEntries(Array.from({ length: count }, (_, i) => [`/${i}`, 'x']));

  it('splits more than 10,000 URLs', async () => {
    await release({}, many(20_001));
    expect(await submit()).toBe(0);
    expect(posts.map(({ body }) => body.urlList.length)).toEqual([
      10_000, 10_000, 1,
    ]);
    const sent = posts.flatMap(({ body }) => body.urlList);
    expect(new Set(sent).size).toBe(20_001);
    expect(said()).toContain('submitted 20001 URL(s): 20001 added');
  });

  it('reports a refusal', async () => {
    await release(BEFORE, AFTER);
    const retry = { headers: { 'retry-after': '600' } };
    for (const [status, meaning, more] of [
      [400, 'bad format'],
      [403, 'key not valid'],
      [422, 'URLs not of the host, or key mismatch'],
      [429, 'too many requests', '; retry after 600'],
      [500, 'unexpected'],
    ] as [number, string, string?][]) {
      messages = [];
      replies = [{ status, ...(more && retry) }];
      expect(await submit()).toBe(1);
      expect(messages).toEqual([
        `vite-seo indexnow: ${origin}/indexnow answered ${status} (${meaning}); 0 of 3 URL(s) submitted${more ?? ''}`,
      ]);
    }
    await release({}, many(10_001));
    replies = [{}, { status: 429 }];
    expect(await submit()).toBe(1);
    expect(said()).toContain('10000 of 10001');
    expect(said()).not.toMatch(/retry after \D*$/);
  });

  it('a redirected submission is a failure', async () => {
    await release(BEFORE, AFTER);
    replies = [{ status: 301, headers: { location: '/moved' } }];
    answers['/moved'] = {};
    expect(await submit()).toBe(1);
    expect(said()).toContain(
      'answered 301 (a redirect: pass the final URL as --endpoint); 0 of 3',
    );
    expect(requests.at(-1)).toBe('POST /indexnow');
    expect(requests).toHaveLength(3);
  });

  it('202 is accepted as pending', async () => {
    await release({}, many(10_001));
    replies = [{ status: 202 }, {}];
    expect(await submit()).toBe(0);
    expect(said()).toMatch(/0 removed \(key validation pending\)$/);
  });

  it('exits 2 on a wrong command line', async () => {
    await release(BEFORE, AFTER);
    const previous = ['--previous', `${origin}/old.json`];
    for (const args of [
      [dist],
      [dist, '--previous'],
      [dist, '--previous', ''],
      [...previous],
      [dist, ...previous, '--nope'],
      [dist, ...previous, '--endpoint', 'ftp://127.0.0.1/indexnow'],
      [dist, ...previous, '--endpoint', 'indexnow'],
      [dist, dist, ...previous],
      [dist, '--previous', 's3://bucket/h.json'],
      [dist, '--previous', 'htps://example.com/h.json'],
      [dist, '--previous', 'file:///h.json'],
    ]) {
      messages = [];
      expect(await call(args), args.join(' ')).toBe(2);
      expect(said()).toContain(INDEXNOW_USAGE);
    }
    expect(await run([], (message) => messages.push(message))).toBe(2);
    expect(messages.at(-1)).toContain(INDEXNOW_USAGE);
    expect(requests).toEqual([]);
  });

  it('exits 2 on a build that cannot be submitted', async () => {
    await release(BEFORE, AFTER);
    const file = join(dist, 'vite-seo.hashes.json');
    const other = join(dist, 'test-key-5678.txt');
    await writeFile(other, 'test-key-5678');
    expect(await submit()).toBe(2);
    expect(said()).toContain('test-key-1234, test-key-5678');
    await rm(other);
    await rm(join(dist, `${key}.txt`));
    expect(await submit()).toBe(2);
    expect(said()).toContain('no IndexNow key file');
    await writeFile(join(dist, `${key}.txt`), key);
    await writeFile(file, '{}');
    expect(await submit()).toBe(2);
    expect(said()).toContain('is not a vite-seo.hashes.json');
    messages = [];
    await rm(file);
    expect(await submit()).toBe(2);
    expect(said()).toContain('vite-seo.hashes.json');
    expect(requests).toEqual([]);
  });
});
