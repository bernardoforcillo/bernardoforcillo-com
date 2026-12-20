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
    .locator(
      'a[href^="/blog/"][href*="/security/"], a[href^="/blog/"][href*="/engineering/"], a[href^="/blog/"][href*="/compliance/"]',
    )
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
});

test('/healthz is plain text ok', async ({ request }) => {
  const response = await request.get('/healthz');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('text/plain');
  expect((await response.text()).trim()).toBe('ok');
});

test('/config.js exposes GTM_ID from the environment', async ({ request }) => {
  const response = await request.get('/config.js');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain(
    'application/javascript',
  );
  expect(response.headers()['cache-control']).toBe('no-store');
  expect((await response.text()).trim()).toBe(
    'globalThis.__APP_CONFIG__=Object.freeze({"GTM_ID":"GTM-TCMCZB6B"});',
  );
});

test('hashed assets are immutably cacheable', async ({ page, request }) => {
  await page.goto('/');
  const src = await page
    .locator('script[src^="/assets/"]')
    .first()
    .getAttribute('src');
  expect(src).toBeTruthy();
  const response = await request.get(src as string);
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

test('article search filters by full text and category', async ({ page }) => {
  await page.goto('/blog');
  await page.getByLabel('Search articles').fill('zzzz-no-match');
  await expect(page.getByRole('status')).toHaveText('0 articles');
  await page.getByLabel('Search articles').fill('');
  await page
    .getByLabel('Category', { exact: true })
    .selectOption('engineering');
  await expect(
    page.locator('a[href^="/blog/engineering/"]').first(),
  ).toBeVisible();
});

test('navigation fits a narrow mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/blog');
  await expect(
    page
      .getByRole('navigation', { name: 'Main' })
      .getByRole('link', { name: 'Blog' }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test('the Lab is not part of the site', async ({ request }) => {
  const response = await request.get('/lab');
  expect(response.status()).toBe(404);
});

test('redesigned homepage supports both themes and compact screens', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Close and continue without accepting' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Bernardo Forcillo' }),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page
    .getByRole('button', { name: 'Switch between light and dark theme' })
    .click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page
    .getByRole('button', { name: 'Switch between light and dark theme' })
    .click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await page.getByRole('link', { name: 'Explore my work' }).click();
  await expect(page.getByRole('heading', { name: 'Projects.' })).toBeVisible();
});

test('the About journey animates on hover and respects reduced motion', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/about');
  await page
    .getByRole('button', { name: 'Close and continue without accepting' })
    .click();
  const journey = page.getByRole('button', {
    name: 'Play journey from Bernalda to Pisa',
  });
  expect(
    await journey.evaluate((element) => element.parentElement?.tagName),
  ).toBe('P');
  await journey.hover();
  await expect(page.locator('.journey-distance')).toHaveCSS('opacity', '1');
  await expect
    .poll(() =>
      page
        .getByTestId('journey-plane')
        .evaluate((element) => (element as SVGGElement).getCTM()?.e ?? 0),
    )
    .toBeGreaterThan(50);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await journey.focus();
  await expect(page.getByTestId('journey-plane')).toHaveCSS('display', 'none');
  await expect(page.locator('.journey-distance')).toHaveCSS('opacity', '1');
});

test('design inspiration is credited on the Attributions page', async ({
  page,
}) => {
  await page.goto('/attributions');
  await expect(
    page.getByRole('link', { name: 'Miraya van Diepen' }),
  ).toHaveAttribute('href', 'https://www.mirayavandiepen.com/');
});

test('the About journey works on narrow touch screens', async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 320, height: 800 },
    hasTouch: true,
    reducedMotion: 'no-preference',
  });
  try {
    const page = await context.newPage();
    await page.goto('/about');
    await page
      .getByRole('button', { name: 'Close and continue without accepting' })
      .tap();
    const journey = page.getByRole('button', {
      name: 'Play journey from Bernalda to Pisa',
    });
    await journey.tap();
    await expect(journey).toHaveAttribute('data-replay-visible', 'true');
    await expect(page.locator('.journey-distance')).toHaveCSS('opacity', '1');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await expect(
      page.getByRole('link', { name: /What I build/ }),
    ).toBeVisible();
  } finally {
    await context.close();
  }
});
