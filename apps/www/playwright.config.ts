import { spawnSync } from 'node:child_process';
import { defineConfig, devices } from '@playwright/test';
import { containerEngine } from './tests/e2e/engine';

const port = Number(process.env.SMOKE_PORT ?? 8080);
const image = process.env.SMOKE_IMAGE ?? 'bernardoforcillo-com:smoke';

// The tests never build the image. Without this, a missing one would be looked
// up in a remote registry. An old local image cannot be told apart from a
// current one: rebuild it after every change.
if (
  spawnSync(containerEngine, ['image', 'inspect', image], { stdio: 'ignore' })
    .status !== 0
) {
  throw new Error(
    `e2e: no local image "${image}" in ${containerEngine}. Build it first, from the repository root: ${containerEngine} build --load -t ${image} -f apps/www/Dockerfile .`,
  );
}

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  workers: 1,
  reporter: [['list']],
  globalTeardown: './tests/e2e/global-teardown.ts',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `${containerEngine} run --rm --pull=never --name www-smoke -p ${port}:3000 -e GTM_ID=GTM-TCMCZB6B -e POSTHOG_KEY=phc_smoke -e POSTHOG_HOST=https://posthog.invalid ${image}`,
    url: `http://127.0.0.1:${port}/healthz`,
    reuseExistingServer: false,
    timeout: 120_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
