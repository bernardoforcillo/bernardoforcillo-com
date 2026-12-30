import { gunzipSync } from 'node:zlib';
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

test('article search filters by full text and category', async ({ page }) => {
  await page.goto('/blog');
  await page.getByLabel('Search articles').fill('zzzz-no-match');
  await expect(page.getByRole('status')).toHaveText('0 articles');
  await expect(page.getByText('No articles match.')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByLabel('Search articles')).toHaveValue('');
  await expect(page.getByRole('heading', { name: 'Guides' })).toBeVisible();
  await page
    .getByRole('group', { name: 'Category' })
    .getByText('Engineering', { exact: true })
    .click();
  const results = page.getByRole('region', { name: 'All articles' });
  await expect(
    results.locator('a[href^="/blog/engineering/"]').first(),
  ).toBeVisible();
  await expect(
    results.locator('a:not([href^="/blog/engineering/"])'),
  ).toHaveCount(0);
});

test('article search shows the passage that matched', async ({ page }) => {
  await page.goto('/blog');
  await page.getByLabel('Search articles').fill('hash-chained tamper');
  const results = page.getByRole('region', { name: 'Results' });
  await expect(results.locator('mark').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Guides' })).toHaveCount(0);
});

test('a search is kept in the address', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  // Opened from a link.
  await page.goto('/blog?q=2027&category=compliance');
  const field = page.getByLabel('Search articles');
  await expect(field).toHaveValue('2027');
  await expect(page.getByLabel('Compliance')).toBeChecked();
  const results = page.getByRole('region', { name: 'Results' });
  await expect(results.locator('a').first()).toBeVisible();

  // Text stays as typed, even when it looks like a number.
  await field.fill('1.0');
  await expect(page).toHaveURL(/[?&]q=1\.0/);
  await expect(field).toHaveValue('1.0');

  await field.fill('sbom gateway');
  await expect(page).toHaveURL(/[?&]q=sbom(\+|%20)gateway/);
  await results.locator('a').first().click();
  await expect(page).toHaveURL(/\/blog\/compliance\//);
  // Going back halfway through a page transition skips it, with an error.
  await expect(page.locator('h1')).not.toHaveText('Blog.');
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((animation) =>
              (
                animation.effect as KeyframeEffect | null
              )?.pseudoElement?.startsWith('::view-transition'),
            ).length,
      ),
    )
    .toBe(0);
  await page.goBack();
  await expect(field).toHaveValue('sbom gateway');
  await expect(page.getByLabel('Compliance')).toBeChecked();

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(page.getByRole('heading', { name: 'Guides' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the Notes page shows whole notes', async ({ page }) => {
  await page.goto('/notes');
  const note = page.locator('main article').first();
  await expect(note.locator('p').first()).toBeVisible();
  const title = note.getByRole('heading').getByRole('link');
  const name = await title.innerText();
  await title.click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
});

test('a guide opens in place into its articles', async ({ page }) => {
  await page.goto('/blog');
  const guide = page
    .locator('section[aria-labelledby="guides"] details')
    .first();
  const article = guide.locator('ol a').first();
  await expect(article).toBeHidden();
  await guide.locator('summary').click();
  await expect(article).toBeVisible();
  const title = await article.locator('span').nth(1).innerText();
  await article.click();
  await expect(
    page.getByRole('heading', { level: 1, name: title }),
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
  await page.getByRole('link', { name: 'See what I’ve built' }).click();
  await expect(page.getByRole('heading', { name: 'Projects.' })).toBeVisible();
});

test('the About biography opens the move from Bernalda to Pisa on request', async ({
  page,
  request,
}) => {
  // The whole story is in the prerendered page, open or not.
  expect(await (await request.get('/about')).text()).toContain(
    'Moving was a natural next step',
  );
  await page.goto('/about');
  await expect(
    page.getByRole('button', { name: 'connected products', exact: true }),
  ).toBeVisible();
  const story = page.getByText('Moving was a natural next step');
  await expect(story).toBeHidden();
  const pisa = page.getByRole('button', { name: 'Pisa', exact: true });
  await expect(async () => {
    if ((await pisa.getAttribute('aria-expanded')) !== 'true')
      await pisa.click();
    await expect(story).toBeVisible({ timeout: 500 });
  }).toPass();
  await expect(
    page.getByRole('button', { name: 'Play journey from Bernalda to Pisa' }),
  ).toHaveCount(0);
});

test('design inspiration is credited on the Attributions page', async ({
  page,
}) => {
  await page.goto('/attributions');
  await expect(
    page.getByRole('link', { name: 'Miraya van Diepen' }),
  ).toHaveAttribute('href', 'https://www.mirayavandiepen.com/');
});

test('the About biography fits narrow touch screens', async ({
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
    await page.getByRole('button', { name: 'Tell me everything' }).tap();
    await expect(
      page.getByText('Moving was a natural next step'),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
    await page.getByRole('button', { name: 'Keep it short' }).tap();
    await expect(page.getByText('Moving was a natural next step')).toBeHidden();
  } finally {
    await context.close();
  }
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

test('the introduction plays its icons, rests, and replays on hover', async ({
  page,
}) => {
  await page.goto('/');
  const playing = () =>
    page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (animation) =>
              animation instanceof CSSAnimation &&
              animation.animationName.startsWith('accent-') &&
              animation.playState === 'running',
          ).length,
    );
  // WCAG 2.2.2: motion that starts by itself ends within five seconds.
  await expect.poll(playing, { timeout: 8_000 }).toBe(0);
  await page.getByText('developer tools').hover();
  await expect.poll(playing).toBeGreaterThan(0);
});

test('reduced motion leaves the introduction still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByText('developer tools').hover();
  expect(
    await page
      .locator('.accent-caret')
      .evaluate((element) => getComputedStyle(element).animationName),
  ).toBe('none');
});

test('a project on the home page opens in place, ready to try', async ({
  page,
}) => {
  await page.goto('/');
  const ward = page
    .getByRole('region', { name: 'What I’ve built' })
    .locator('details')
    .filter({ hasText: 'Ward' });
  await expect(ward.locator('code')).toBeHidden();
  await ward.locator('summary').click();
  await expect(ward.locator('code')).toContainText('ward scan');
  await ward.getByRole('link', { name: 'More about Ward' }).click();
  await expect(page).toHaveURL(/\/projects\/ward$/);
});

test('the footer shows the local time in Pisa', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('footer time')).toHaveText(/^\d{2}:\d{2}$/);
});

test('the contact address copies on click', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Close and continue without accepting' })
    .click();
  await page.getByRole('button', { name: /^Copy / }).click();
  await expect(page.getByText('Copied', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    'me@bernardoforcillo.com',
  );
});

test('a post opened from the home page starts at its title', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  const link = page
    .locator('section[aria-label="Latest writing"] a[href^="/blog/"]')
    .first();
  await link.locator('h3').waitFor();
  const title = await link.locator('h3').innerText();
  await link.click();
  await expect(
    page.getByRole('heading', { level: 1, name: title }),
  ).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(errors).toEqual([]);
});

test('the motto on the About page is fully lit once scrolled into view', async ({
  page,
}) => {
  await page.goto('/about');
  // The clock only shows once the page is live and has settled its scroll.
  await expect(page.locator('footer time')).toHaveText(/^\d{2}:\d{2}$/);
  const lines = page.locator('.motto strong');
  await expect(lines).toHaveCount(3);
  const progress = () =>
    lines.evaluateAll((all) =>
      all.map((line) =>
        Number(line.getAnimations()[0]?.effect?.getComputedTiming().progress),
      ),
    );
  expect(await progress()).toEqual([0, 0, 0]);
  await page
    .locator('.motto')
    .evaluate((motto) =>
      motto.scrollIntoView({ block: 'start', behavior: 'instant' }),
    );
  await expect.poll(progress).toEqual([1, 1, 1]);
});

test('the project demos show the right command and route', async ({ page }) => {
  await page.goto('/projects');
  await page
    .getByRole('button', { name: 'Close and continue without accepting' })
    .click();
  await page.getByText('Signed SBOM', { exact: true }).click();
  await expect(
    page.getByText('ward scan . -o sbom.cdx.json --sign-key key.pem'),
  ).toBeVisible();
  const match = page
    .getByRole('list', { name: 'Routes' })
    .locator('li[aria-current]');
  await expect(match).toContainText('/users/:id');
  await page.getByText('/users/me', { exact: true }).click();
  await expect(match).toHaveText('app.GET("/users/me", currentUser)');
});

test('an article shows its contents and follows the reader', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/blog/security/cra-engineering');
  const outline = page.getByRole('navigation', { name: 'On this page' });
  await expect(outline).toHaveCount(1);
  const link = outline.getByRole('link', { name: 'AI components' });
  await expect(link).not.toHaveAttribute('aria-current');
  await link.click();
  await expect(page).toHaveURL(/#/);
  await expect(link).toHaveAttribute('aria-current', 'location');
  await expect(outline.locator('[aria-current]')).toHaveCount(1);
  await expect(
    page.getByRole('heading', { name: 'AI components' }),
  ).toBeInViewport();
});

test('an article fits a narrow screen, with its contents on request', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/blog/security/cra-engineering');
  await page
    .getByRole('button', { name: 'Close and continue without accepting' })
    .click();
  const link = page
    .getByRole('navigation', { name: 'On this page' })
    .getByRole('link', { name: 'AI components' });
  await expect(link).toBeHidden();
  await page.locator('summary', { hasText: 'On this page' }).click();
  await expect(link).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

for (const path of ['/blog/security/cra-engineering', '/projects/ward']) {
  test(`the code on ${path} copies on click`, async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(path);
    await page
      .getByRole('button', { name: 'Close and continue without accepting' })
      .click();
    const block = page.locator('.code-block').first();
    await block.locator('.code-copy').click();
    await expect(page.getByText('Code copied')).toBeAttached();
    const code = (await block.locator('pre').textContent())?.trimEnd();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied.replaceAll('\r\n', '\n')).toBe(code);
  });
}

test('an article leads to the next one in its guide', async ({ page }) => {
  await page.goto('/blog/security/cra-engineering');
  const next = page.getByRole('region', { name: 'Next in the guide' });
  const title = await next.getByRole('heading', { level: 3 }).innerText();
  await next.getByRole('heading', { level: 3 }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: title }),
  ).toBeVisible();
});

test('a topic of an article searches the blog', async ({ page }) => {
  await page.goto('/blog/security/cra-engineering');
  await page.getByRole('link', { name: 'sbom', exact: true }).click();
  await expect(page).toHaveURL(/\/blog\?q=sbom$/);
  await expect(page.getByLabel('Search articles')).toHaveValue('sbom');
});

test('searched words reach analytics only as their own event', async ({
  browser,
}) => {
  // PostHog sends nothing from a browser that says it is automated.
  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36',
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
    Object.defineProperty(navigator, 'userAgentData', { get: () => undefined });
  });
  // Google is not needed here: what it would be told sits in the dataLayer.
  await page.route('https://www.googletagmanager.com/**', (route) =>
    route.abort(),
  );
  await page.route('**/config.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'globalThis.__APP_CONFIG__={GTM_ID:"GTM-TEST",POSTHOG_KEY:"phc_smoke",POSTHOG_HOST:"https://posthog.invalid"};',
    }),
  );
  const sent: string[] = [];
  await page.route('https://posthog.invalid/**', (route) => {
    const body = route.request().postDataBuffer();
    if (body) {
      const text = body[0] === 0x1f ? gunzipSync(body) : body;
      sent.push(decodeURIComponent(route.request().url()), text.toString());
    }
    return route.fulfill({
      json: {},
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
      },
    });
  });

  await page.goto('/blog?q=gateway');
  await page.getByRole('button', { name: 'Accept all' }).click();
  await page.getByLabel('Search articles').fill('sbom');
  const entries = () =>
    page.evaluate(() =>
      ((window as { dataLayer?: unknown[] }).dataLayer ?? []).map((entry) =>
        JSON.stringify(entry),
      ),
    );
  const about = (list: string[], word: string) =>
    list.filter((text) => text.includes(word));
  await expect
    .poll(async () => about(await entries(), '"search_term":"sbom"').length)
    .toBe(1);
  await expect
    .poll(() => about(sent, '"search_term":"sbom"').length, { timeout: 15000 })
    .toBeGreaterThan(0);

  const all = [...(await entries()), ...sent].join('\n');
  expect(all).toContain('/blog');
  expect(all).not.toMatch(/[?&]q=(gateway|sbom)/);
  await context.close();
});
