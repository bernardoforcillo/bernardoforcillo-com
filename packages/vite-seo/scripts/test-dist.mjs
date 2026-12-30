/**
 * Tests the built package as a site without TanStack and React installs it.
 * Needs `dist`: run the build first.
 */
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import {
  cp,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rm,
  symlink,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import ts from 'typescript';

const exec = promisify(execFile);
const source = join(dirname(fileURLToPath(import.meta.url)), '..');
const LINKED = ['linkedom', 'turndown', 'yaml', 'vite'];

let tmp;
let pkg;
const links = [];

before(async () => {
  // Outside the repository, whose node_modules hold the peers.
  tmp = await realpath(await mkdtemp(join(tmpdir(), 'vite-seo-dist-')));
  const modules = join(tmp, 'node_modules');
  pkg = join(modules, '@bernardoforcillo/vite-seo');
  await mkdir(pkg, { recursive: true });
  for (const name of ['package.json', 'bin', 'dist'])
    await cp(join(source, name), join(pkg, name), { recursive: true });
  for (const name of LINKED) {
    const link = join(modules, name);
    const target = await realpath(join(source, 'node_modules', name));
    await symlink(target, link, 'junction');
    links.push(link);
  }
});

after(async () => {
  if (!tmp) return;
  // First, so that nothing can be deleted through them.
  for (const link of links) await unlink(link);
  await rm(tmp, { recursive: true, force: true });
});

/** Runs `code` as a module in the site, and gives what it passes to `out`. */
async function run(code) {
  const mark = '@@result:';
  const { stdout } = await exec(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `const out = (value) => console.log('${mark}' + JSON.stringify(value));\n${code}`,
    ],
    { cwd: tmp },
  );
  const line = stdout.split(/\r?\n/).find((text) => text.startsWith(mark));
  assert.ok(line, `no result in: ${stdout}`);
  return JSON.parse(line.slice(mark.length));
}

let site;
/** Builds the multi-page fixture, once; gives its output folder. */
const buildSite = () => {
  site ??= (async () => {
    const root = join(tmp, 'mpa');
    await cp(join(source, 'test-fixtures/plugin/mpa'), root, {
      recursive: true,
    });
    await run(`
      import { build } from 'vite';
      import { viteSeo } from '@bernardoforcillo/vite-seo/vite';
      await build({
        root: 'mpa',
        configFile: false,
        logLevel: 'silent',
        plugins: [
          viteSeo({
            siteUrl: 'https://example.com',
            indexnow: { key: 'test-key-1234' },
          }),
        ],
        build: { rollupOptions: { input: ['mpa/index.html', 'mpa/about/index.html'] } },
      });
      out(true);
    `);
    return join(root, 'dist');
  })();
  return site;
};

test('the peers are really absent', async () => {
  const codes = await run(`
    const codes = [];
    for (const name of ['react', 'react-dom/server', '@tanstack/react-router'])
      codes.push(await import(name).then(() => 'found', (err) => err.code));
    out(codes);
  `);
  assert.deepEqual(codes, Array(3).fill('ERR_MODULE_NOT_FOUND'));
});

test('the root and /vite load without the peers', async () => {
  const names = await run(`
    import { article } from '@bernardoforcillo/vite-seo';
    import { viteSeo } from '@bernardoforcillo/vite-seo/vite';
    out([article({ headline: 'x' })['@type'], viteSeo().name]);
  `);
  assert.deepEqual(names, ['Article', 'vite-seo']);
});

test('a plain multi-page site builds without the peers', async () => {
  const dist = await buildSite();
  const sitemap = await readFile(join(dist, 'sitemap.xml'), 'utf8');
  assert.match(sitemap, /<loc>https:\/\/example\.com\/about<\/loc>/);
  assert.match(await readFile(join(dist, 'about.md'), 'utf8'), /\w/);
});

test('the command runs without the peers', async () => {
  const dist = await buildSite();
  // Rejects unless it exits 0.
  await exec(process.execPath, [join(pkg, 'bin/vite-seo.js'), 'check', dist], {
    cwd: tmp,
  });
});

test('a real build feeds indexnow', async () => {
  const dist = await buildSite();
  const hashes = JSON.parse(
    await readFile(join(dist, 'vite-seo.hashes.json'), 'utf8'),
  );
  hashes.pages['/about'] = 'altered';
  await writeFile(join(tmp, 'previous.json'), JSON.stringify(hashes));
  const { stdout } = await exec(
    process.execPath,
    [
      join(pkg, 'bin/vite-seo.js'),
      'indexnow',
      dist,
      '--previous',
      'previous.json',
      '--dry-run',
    ],
    { cwd: tmp },
  );
  assert.equal(stdout, 'changed https://example.com/about\n');
});

test('defineSeo loads from /tanstack without the peers', async () => {
  const root = join(tmp, 'tree');
  await mkdir(join(root, 'src'), { recursive: true });
  await writeFile(join(root, 'index.html'), '<!doctype html><title>t</title>');
  await writeFile(
    join(root, 'src/routeTree.gen.ts'),
    'export const routeTree = {};',
  );
  const { meta, message } = await run(`
    import { build } from 'vite';
    import { viteSeo } from '@bernardoforcillo/vite-seo/vite';
    import { defineSeo, tanstack } from '@bernardoforcillo/vite-seo/tanstack';
    const { meta } = defineSeo({ title: 'T' }).rootHead();
    const message = await build({
      root: 'tree',
      configFile: false,
      logLevel: 'silent',
      plugins: [viteSeo({ adapters: [tanstack()] })],
    }).then(() => 'built', (err) => err.message);
    out({ meta, message });
  `);
  assert.deepEqual(meta[0], { title: 'T' });
  assert.match(message, /requires "@tanstack\/react-router"/);
});

test('the browser entry matches the Node entry', async () => {
  const { node, browser, message } = await run(`
    const load = (file) => import('./node_modules/@bernardoforcillo/vite-seo/dist/' + file);
    const node = await load('tanstack.js');
    const browser = await load('tanstack.browser.js');
    let message = 'nothing thrown';
    try { browser.tanstack(); } catch (err) { message = err.message; }
    out({ node: Object.keys(node), browser: Object.keys(browser), message });
  `);
  assert.deepEqual(node, ['defineSeo', 'tanstack']);
  assert.deepEqual(browser, node);
  assert.match(message, /belongs in vite\.config/);
});

test('a client bundle of /tanstack holds no build code', async () => {
  await mkdir(join(tmp, 'client'));
  await writeFile(
    join(tmp, 'client/main.js'),
    `import { defineSeo } from '@bernardoforcillo/vite-seo/tanstack';
document.title = defineSeo({ title: 'T' }).rootHead().meta[0].title;`,
  );
  const { chunks, warnings } = await run(`
    import { build, createLogger } from 'vite';
    const warnings = [];
    const customLogger = createLogger('silent');
    customLogger.warn = customLogger.warnOnce = (text) => void warnings.push(text);
    const { output } = await build({
      root: 'client',
      configFile: false,
      customLogger,
      build: { write: false, rollupOptions: { input: 'client/main.js' } },
    });
    out({ chunks: output.map(({ code, source }) => String(code ?? source)), warnings });
  `);
  assert.equal(chunks.length, 1);
  assert.match(chunks[0], /document\.title/);
  assert.doesNotMatch(chunks[0], /parseHTML|turndown/i);
  assert.deepEqual(warnings, []);
});

/**
 * What the editor says about `code` in a site with no peer at all, and which
 * files its types come from.
 */
async function checkTypes(t, code) {
  const root = await realpath(await mkdtemp(join(tmpdir(), 'vite-seo-types-')));
  t.after(() => rm(root, { recursive: true, force: true }));
  const installed = join(root, 'node_modules/@bernardoforcillo/vite-seo');
  await mkdir(installed, { recursive: true });
  for (const name of ['package.json', 'dist'])
    await cp(join(source, name), join(installed, name), { recursive: true });
  const file = join(root, 'site.ts').replaceAll('\\', '/');
  await writeFile(file, code);
  const service = ts.createLanguageService({
    getCompilationSettings: () => ({
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.NodeNext,
      strict: true,
      skipLibCheck: false,
      types: [],
      noEmit: true,
    }),
    getScriptFileNames: () => [file],
    getScriptVersion: () => '1',
    getScriptSnapshot: (name) => {
      const text = ts.sys.readFile(name);
      return text === undefined
        ? undefined
        : ts.ScriptSnapshot.fromString(text);
    },
    getCurrentDirectory: () => root,
    getDefaultLibFileName: ts.getDefaultLibFilePath,
    fileExists: ts.sys.fileExists,
    readFile: ts.sys.readFile,
    directoryExists: ts.sys.directoryExists,
    getDirectories: ts.sys.getDirectories,
  });
  const program = service.getProgram();
  const dist = `${installed.replaceAll('\\', '/')}/dist/`;
  return {
    errors: ts
      .getPreEmitDiagnostics(program)
      .map((d) => ts.flattenDiagnosticMessageText(d.messageText, ' ')),
    files: program
      .getSourceFiles()
      .filter(({ fileName }) => fileName.startsWith(dist))
      .map(({ fileName }) => fileName.slice(dist.length)),
    deprecated: service
      .getSuggestionDiagnostics(file)
      .filter(({ reportsDeprecated }) => reportsDeprecated)
      .map((d) => code.slice(d.start, d.start + d.length)),
  };
}

test('the types of the root need no peer', async (t) => {
  const { errors, files } = await checkTypes(
    t,
    `import { article } from '@bernardoforcillo/vite-seo';
export const post = article({ headline: 'x' });`,
  );
  assert.ok(files.includes('index.d.ts'), files.join());
  assert.ok(!files.includes('vite.d.ts'), files.join());
  assert.deepEqual(errors, []);
});

test('the types of /tanstack need no peer', async (t) => {
  const { errors, files } = await checkTypes(
    t,
    `import { defineSeo, tanstack } from '@bernardoforcillo/vite-seo/tanstack';
export const site = defineSeo({ title: 'T' });
export const adapter = tanstack({ prerender: false });`,
  );
  assert.ok(files.includes('tanstack.d.ts'), files.join());
  assert.ok(!files.includes('vite.d.ts'), files.join());
  assert.deepEqual(errors, []);
});

test('the types that moved to /tanstack are marked deprecated', async (t) => {
  const { deprecated } = await checkTypes(
    t,
    `import type { Head } from '@bernardoforcillo/vite-seo';
import type { PrerenderOptions } from '@bernardoforcillo/vite-seo/vite';
export type Used = [Head, PrerenderOptions];`,
  );
  assert.deepEqual([...new Set(deprecated)].sort(), [
    'Head',
    'PrerenderOptions',
  ]);
});
