import { expect, test } from '@playwright/test';

test('the home page is prerendered and returns 200', async ({ request }) => {
  const response = await request.get('/');
  expect(response.status()).toBe(200);
  const html = await response.text();
  expect(html).toContain('<h1');
  expect(html).toContain('<script src="/config.js"');
});

test('a list page renders and links to detail pages', async ({ page }) => {
  const response = await page.goto('/blog');
  expect(response?.status()).toBe(200);
  const links = page.locator('a[href^="/blog/"]');
  expect(await links.count()).toBeGreaterThan(0);
});

test('a detail page reached from the list renders a heading', async ({
  page,
}) => {
  await page.goto('/blog');
  const href = await page
    .locator('a[href^="/blog/"]')
    .first()
    .getAttribute('href');
  expect(href).toBeTruthy();
  const response = await page.goto(href as string);
  expect(response?.status()).toBe(200);
  await expect(page.locator('h1').first()).not.toBeEmpty();
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
});

test('/wp-admin renders its bare layout', async ({ page }) => {
  const response = await page.goto('/wp-admin');
  expect(response?.status()).toBe(200);
  await expect(page.locator('h1')).toContainText('wordpress');
  await expect(page.locator('nav')).toHaveCount(0);
});

test('an unknown path returns a real 404 with the 404 page body', async ({
  page,
}) => {
  const response = await page.goto('/definitely-not-a-page');
  expect(response?.status()).toBe(404);
  expect(response?.headers()['content-type']).toContain('text/html');
  await expect(page.locator('body')).toContainText('404');
  // Markers of 404/index.html, so a home-page fallback cannot pass. Read them
  // from the served bytes: hydration replaces the document title.
  const html = await response?.text();
  expect(html).toContain('Page not found - Bernardo Forcillo</title>');
  expect(html).toContain('<meta name="robots" content="noindex,nofollow"/>');
});

test('/healthz is plain text ok', async ({ request }) => {
  const response = await request.get('/healthz');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/plain');
  expect((await response.text()).trim()).toBe('ok');
});

test('/config.js exposes the allowlisted environment, revalidated each time', async ({
  request,
}) => {
  const response = await request.get('/config.js', { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain(
    'application/javascript',
  );
  expect(response.headers()['cache-control']).toBe('no-cache');
  expect((await response.text()).trim()).toBe(
    'globalThis.__APP_CONFIG__=Object.freeze({"GTM_ID":"GTM-TCMCZB6B","POSTHOG_KEY":"phc_smoke","POSTHOG_HOST":"https://posthog.invalid"});',
  );
});

test('hashed assets are immutably cacheable', async ({ page, request }) => {
  await page.goto('/');
  const src = await page
    .locator('script[src^="/assets/"]')
    .first()
    .getAttribute('src');
  expect(src).toBeTruthy();
  const response = await request.get(src as string, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()['cache-control']).toBe(
    'public, max-age=31536000, immutable',
  );
});

test('navigation after hydration stays client side', async ({ page }) => {
  await page.goto('/');
  await page.locator('nav a[href="/blog"]').first().waitFor();
  await page.evaluate(() => {
    (window as unknown as { __navMarker?: number }).__navMarker = 1;
  });
  await page.locator('nav a[href="/blog"]').first().click();
  await page.waitForURL('**/blog');
  const marker = await page.evaluate(
    () => (window as unknown as { __navMarker?: number }).__navMarker,
  );
  expect(marker).toBe(1);
});

test('HSTS covers one year, without subdomains or preload', async ({
  request,
}) => {
  const response = await request.get('/', { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()['strict-transport-security']).toBe(
    'max-age=31536000',
  );
});

test('the www host redirects to the apex', async ({ request }) => {
  const response = await request.get('/about?x=1', {
    headers: { host: 'www.bernardoforcillo.com' },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(301);
  expect(response.headers().location).toBe(
    'https://bernardoforcillo.com/about?x=1',
  );
});

test('a trailing slash redirects to the bare path', async ({ request }) => {
  const response = await request.get('/about/', { maxRedirects: 0 });
  expect(response.status()).toBe(301);
  expect(response.headers().location).toBe('/about');
});

test('a markdown twin names its HTML page as canonical', async ({
  request,
}) => {
  const response = await request.get('/about.md', { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers().link).toBe(
    '<https://bernardoforcillo.com/about>; rel="canonical"',
  );
});

test('a renamed post redirects once and keeps the query', async ({
  request,
}) => {
  const response = await request.get(
    '/blog/security/cra-for-ctos?utm_source=linkedin',
    { maxRedirects: 0 },
  );
  expect(response.status()).toBe(301);
  const location = '/blog/security/cra-engineering?utm_source=linkedin';
  expect(response.headers().location).toBe(location);
  // One hop: the target answers itself instead of redirecting again.
  const target = await request.get(location, { maxRedirects: 0 });
  expect(target.status()).toBe(200);
});

test('site-manifest.json is served as version 2', async ({ request }) => {
  const response = await request.get('/site-manifest.json');
  expect(response.status()).toBe(200);
  expect((await response.json()).version).toBe(2);
});

test('/config.js is not part of the manifest or the sitemap', async ({
  request,
}) => {
  const config = await request.get('/config.js', { maxRedirects: 0 });
  expect(config.status()).toBe(200);
  expect(config.headers()['cache-control']).not.toContain('immutable');
  for (const path of ['/site-manifest.json', '/sitemap.xml']) {
    const response = await request.get(path);
    expect(response.status()).toBe(200);
    expect(await response.text()).not.toContain('config.js');
  }
});

test('/index.html redirects to the root and keeps the query', async ({
  request,
}) => {
  const response = await request.get('/index.html?x=1', { maxRedirects: 0 });
  expect(response.status()).toBe(301);
  expect(response.headers().location).toBe('/?x=1');
});

// Neither the 404 page nor a markdown copy of it may answer 200: both would be
// indexable.
test('the 404 page is never served with 200', async ({ request }) => {
  for (const [path, status] of [
    ['/404', 404],
    ['/404.md', 404],
  ] as const) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(status);
  }
});

test('the 404 title and robots survive hydration', async ({ page }) => {
  await page.goto('/definitely-not-a-page');
  // The served bytes are already right: wait until React has taken over.
  await page.waitForFunction(() =>
    [...document.body.children].some((element) =>
      Object.keys(element).some((key) => key.startsWith('__reactFiber')),
    ),
  );
  await page.waitForLoadState('networkidle');
  await expect(page).toHaveTitle('Page not found - Bernardo Forcillo');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    'noindex,nofollow',
  );
});
