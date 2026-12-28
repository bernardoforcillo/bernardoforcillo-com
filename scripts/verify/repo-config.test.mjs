import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

const readText = (relativePath) =>
  readFileSync(join(repoRoot, relativePath), 'utf8');

const readJson = (relativePath) => JSON.parse(readText(relativePath));

// Post-condition, not a new edit: plan 1 Task 15 already set this and its
// assert-no-next.mjs gate enforces it. Asserted here so that a later task in
// this plan cannot quietly regress it.
test('root package.json still requires Node 24', () => {
  const pkg = readJson('package.json');
  assert.equal(pkg.engines.node, '>=24');
});

test('root package.json keeps the engine shim and the turbo test script', () => {
  const pkg = readJson('package.json');
  assert.equal(pkg.scripts.container, 'node scripts/container-engine.mjs');
  // `apps/www/server` has no package.json, so turbo never sees it: without the
  // test:go leg the root script would silently skip the binary that serves the
  // whole site.
  assert.equal(pkg.scripts.test, 'pnpm turbo test && pnpm test:go');
  assert.ok(existsSync(join(repoRoot, 'scripts/container-engine.mjs')));
});

test('root package.json exposes the Go and e2e test scripts', () => {
  const pkg = readJson('package.json');
  assert.equal(pkg.scripts['test:go'], 'go test ./apps/www/server/...');
  assert.equal(
    pkg.scripts['test:e2e'],
    'pnpm turbo test:e2e --filter=@bernardoforcillo-com/www',
  );
});

test('shell scripts are pinned to LF endings', () => {
  const attributes = readText('.gitattributes');
  assert.match(attributes, /^\*\.sh text eol=lf$/m);
  for (const script of [
    'scripts/verify/container-smoke.sh',
    'scripts/verify/k8s-check.sh',
  ]) {
    if (!existsSync(join(repoRoot, script))) {
      continue;
    }
    assert.ok(!readText(script).includes('\r'), `${script} has CRLF endings`);
  }
});

test('turbo build outputs are complete and free of Next.js artifacts', () => {
  const turbo = readJson('turbo.json');
  const outputs = turbo.tasks.build.outputs;
  assert.ok(outputs.includes('dist/**'));
  assert.ok(outputs.includes('.content-collections/**'));
  // The next two are post-conditions from plan 1 Task 15: they guard against a
  // regression, they are not this task's edit.
  assert.equal(turbo.tasks.build.env, undefined);
  for (const output of outputs) {
    assert.ok(
      !output.includes('.next'),
      `stale Next.js output glob: ${output}`,
    );
  }
});

test('turbo exposes a non-cached test:e2e task', () => {
  const turbo = readJson('turbo.json');
  assert.equal(turbo.tasks['test:e2e']?.cache, false);
});

test('biome leaves the generated route tree alone', () => {
  const biome = readJson('biome.json');
  // linter.ignore is plan 1 Task 15's edit, asserted here as a post-condition.
  assert.ok(biome.linter.ignore.includes('**/routeTree.gen.ts'));
  assert.ok(biome.formatter.ignore.includes('**/routeTree.gen.ts'));
  // files.ignore is the only list that also silences organizeImports, which is
  // a third analyzer alongside the formatter and the linter and has no ignore
  // list of its own. Dropping this entry reverts commit eb2d196 and reopens the
  // 218-line churn loop, so it is asserted, not forbidden.
  assert.ok(
    biome.files.ignore.includes('**/routeTree.gen.ts'),
    'files.ignore is the only list organizeImports honours',
  );
});

test('.dockerignore excludes generated trees at every depth', () => {
  const dockerignore = readText('.dockerignore');
  const lines = dockerignore.split(/\r?\n/);
  const required = [
    '**/node_modules',
    '**/dist',
    '**/.output',
    '**/.content-collections',
    '**/.turbo',
    '**/*.test',
    '**/*.exe',
    'playwright-report',
    'test-results',
  ];
  for (const pattern of required) {
    assert.ok(lines.includes(pattern), `.dockerignore is missing ${pattern}`);
  }
  // The bare forms plan 1 Task 15 appended are strictly subsumed by the
  // recursive ones and must not survive as dead duplicates.
  for (const dead of ['.output', '.content-collections', '.tanstack']) {
    assert.ok(
      !lines.includes(dead),
      `.dockerignore still carries the dead bare pattern ${dead}`,
    );
  }
  assert.ok(
    !/^\*\.mdx?$/m.test(dockerignore),
    'markdown is build input (apps/www/content); it must never be excluded',
  );
});

test('the Dockerfile has the five expected stages and base images', () => {
  const dockerfile = readText('apps/www/Dockerfile');
  const stages = [...dockerfile.matchAll(/^FROM \S+ AS (\S+)$/gm)].map(
    (match) => match[1],
  );
  assert.deepEqual(stages, ['base', 'deps', 'builder', 'gobuilder', 'runner']);
  assert.match(dockerfile, /^FROM node:24-alpine AS base$/m);
  assert.match(dockerfile, /^FROM golang:1\.25-alpine AS gobuilder$/m);
  assert.match(
    dockerfile,
    /^FROM gcr\.io\/distroless\/static-debian12:nonroot AS runner$/m,
  );
  assert.match(dockerfile, /^USER 65532:65532$/m);
  assert.match(dockerfile, /^EXPOSE 3000$/m);
  assert.ok(
    !/^#\s*syntax=/m.test(dockerfile),
    'a BuildKit frontend directive makes the image unbuildable under Podman',
  );
});

test('the Dockerfile copies the Go workspace explicitly', () => {
  const dockerfile = readText('apps/www/Dockerfile');
  assert.match(dockerfile, /COPY go\.work\* \.\//);
  assert.ok(!dockerfile.includes('packages/static-server'));
  // go.sum must be in place before the download that verifies against it.
  assert.match(
    dockerfile,
    /COPY apps\/www\/server\/go\.\* \.\/apps\/www\/server\/\r?\n[\s\S]*RUN go mod download/,
  );
  assert.match(dockerfile, /COPY apps\/www\/server \.\/apps\/www\/server/);
  assert.match(
    dockerfile,
    /COPY --from=builder \/app\/apps\/www\/dist\/client \.\/apps\/www\/server\/dist/,
  );
});

test('the Dockerfile asserts the build output instead of repairing it', () => {
  const dockerfile = readText('apps/www/Dockerfile');
  assert.match(
    dockerfile,
    /RUN test ! -e apps\/www\/dist\/client\/pages\.json/,
  );
  assert.ok(
    !dockerfile.includes('rm -f apps/www/dist/client/pages.json'),
    'deleting pages.json here would mask a regression in clean-dist.mjs',
  );
});

// The lines of the Dockerfile RUN, or of the workflow step, that runs the check.
const siteCheckBlock = (text, start) => {
  const block = [...text.matchAll(start)]
    .map((match) => match[0])
    .find((candidate) => candidate.includes('cmd/site check'));
  assert.ok(block, 'no block runs cmd/site check');
  return block;
};

const dockerSiteCheck = () =>
  siteCheckBlock(readText('apps/www/Dockerfile'), /^RUN (?:.*\\\r?\n)*.*$/gm);

const workflowSiteCheck = () =>
  siteCheckBlock(
    readText('.github/workflows/verify.yaml'),
    /^ {6}- .*(?:\r?\n(?: {8}.*)?)*/gm,
  );

// The first baseline is the live manifest, the second the sitemap it replaced.
test('site check compares with the live manifest, then the live sitemap', () => {
  for (const block of [dockerSiteCheck(), workflowSiteCheck()]) {
    assert.deepEqual(
      [...block.matchAll(/--previous[\s=]+(\S+)/g)].map((match) => match[1]),
      [
        'https://bernardoforcillo.com/site-manifest.json',
        'https://bernardoforcillo.com/sitemap.xml',
      ],
    );
  }
});

test('nothing swallows a failing site check', () => {
  assert.ok(!workflowSiteCheck().includes('continue-on-error'));
  for (const block of [dockerSiteCheck(), workflowSiteCheck()]) {
    assert.ok(!/\|\|\s*true\b/.test(block), 'the site check ends in "|| true"');
  }
});

test('site check blocks both the image build and pull requests', () => {
  const command =
    /go run github\.com\/bernardoforcillo\/amaro\/addons\/site\/cmd\/site check /;
  const previous = [
    '--previous https://bernardoforcillo.com/site-manifest.json',
    '--previous https://bernardoforcillo.com/sitemap.xml',
  ];
  const dockerfile = readText('apps/www/Dockerfile');
  const workflow = readText('.github/workflows/verify.yaml');
  for (const text of [dockerfile, workflow]) {
    assert.match(text, command);
    for (const flag of previous) {
      assert.ok(text.includes(flag), `missing ${flag}`);
    }
  }
  assert.ok(
    dockerfile.indexOf('cmd/site check') < dockerfile.indexOf('go build'),
  );
  assert.ok(
    workflow.indexOf('pnpm build:web') < workflow.indexOf('cmd/site check'),
  );
  assert.match(workflow, /sarif_file: apps\/www\/server\/site-check\.sarif/);
  assert.match(workflow, /go-version-file: 'apps\/www\/server\/go\.mod'/);
  assert.match(workflow, /cache-dependency-path: 'apps\/www\/server\/go\.sum'/);
});

test('the Dockerfile carries no Next.js leftovers', () => {
  const dockerfile = readText('apps/www/Dockerfile');
  assert.ok(!dockerfile.includes('NEXT_TELEMETRY_DISABLED'));
  assert.ok(!dockerfile.includes('libc6-compat'));
  assert.ok(!dockerfile.includes('.next'));
  assert.ok(
    !/ENV NODE_ENV[= ]production[\s\S]*RUN pnpm install/.test(dockerfile),
    'NODE_ENV=production before pnpm install silently drops devDependencies',
  );
});

test('only the deployment manifest changed under kubernetes/', () => {
  const deployment = readText('kubernetes/main/www/deployment.yaml');
  assert.equal((deployment.match(/path: \/healthz/g) ?? []).length, 3);
  assert.match(deployment, /runAsUser: 65532/);
  assert.match(deployment, /runAsGroup: 65532/);
  assert.match(deployment, /fsGroup: 65532/);
  assert.match(deployment, /seccompProfile:\r?\n\s+type: RuntimeDefault/);
  assert.match(deployment, /memory: '32Mi'/);
  assert.match(deployment, /memory: '16Mi'/);
  assert.ok(!deployment.includes('1001'));
  assert.match(deployment, /containerPort: 3000/);

  const service = readText('kubernetes/main/www/service.yaml');
  assert.match(service, /targetPort: 3000/);
});

// Without the leading "./" npm reads "package/x.tgz" as a GitHub shorthand.
test('the release publishes the tarball as a local file spec', () => {
  const workflow = readText('.github/workflows/release-vite-seo.yaml');
  assert.match(workflow, /run: npm publish \.\/package\/\*\.tgz /);
});

// The smoke tests run against a container image: without a build in the same
// job they would test whatever image the runner happens to hold.
test('CI builds the image, then runs the smoke and e2e tests against it', () => {
  const workflow = readText('.github/workflows/verify.yaml');
  const job = workflow.match(/^ {2}e2e:\r?\n(?:(?: {4}.*)?\r?\n)+/m)?.[0];
  assert.ok(job, 'verify.yaml has no e2e job');

  const steps = [
    'docker build --load -t bernardoforcillo-com:smoke -f apps/www/Dockerfile .',
    'sh scripts/verify/container-smoke.sh bernardoforcillo-com:smoke',
    'playwright install --with-deps chromium',
    'pnpm test:e2e',
  ].map((command) => [command, job.indexOf(command)]);
  for (const [command, at] of steps) {
    assert.ok(at >= 0, `the e2e job does not run "${command}"`);
  }
  assert.deepEqual(
    steps.map(([, at]) => at),
    steps.map(([, at]) => at).sort((a, b) => a - b),
  );
  assert.match(job, /permissions:\r?\n {6}contents: read\r?\n {4}\S/);
  assert.ok(!job.includes('continue-on-error'));
});
