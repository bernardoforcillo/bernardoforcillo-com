import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSENT_COOKIE, CONSENT_VERSION, serializeConsent } from './consent';

// PostHog is replaced by a stub whose import resolves only when the test
// says so, to reproduce a consent change while the chunk is downloading.
const posthogStub = {
  init: vi.fn(),
  capture: vi.fn(),
  opt_in_capturing: vi.fn(),
  opt_out_capturing: vi.fn(),
  startSessionRecording: vi.fn(),
  stopSessionRecording: vi.fn(),
  get_explicit_consent_status: vi.fn(() => 'pending'),
};
let releaseImport: () => void = () => {
  // Replaced by gatePostHogImport before each test.
};
const gatePostHogImport = () => {
  const gate = new Promise<void>((resolve) => {
    releaseImport = resolve;
  });
  vi.doMock('posthog-js', async () => {
    await gate;
    return { default: posthogStub };
  });
};

const consentCookie = (analytics: boolean) =>
  `${CONSENT_COOKIE}=${serializeConsent({
    version: CONSENT_VERSION,
    analytics,
    date: '2026-11-29T10:00:00.000Z',
  })}`;

const setupBrowser = (analytics: boolean) => {
  const target = new EventTarget();
  const fakeWindow = Object.assign(target, {
    __APP_CONFIG__: { POSTHOG_KEY: 'phc_test' },
    location: { href: 'https://example.test/', pathname: '/' },
  });
  vi.stubGlobal('window', fakeWindow);
  vi.stubGlobal('document', {
    cookie: consentCookie(analytics),
    title: 'T',
    referrer: '',
  });
};

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('initPostHog consent handling', () => {
  beforeEach(() => {
    vi.resetModules();
    gatePostHogImport();
    for (const fn of Object.values(posthogStub)) fn.mockClear();
  });
  afterEach(() => vi.unstubAllGlobals());

  it('does not load PostHog without consent', async () => {
    setupBrowser(false);
    const { initPostHog } = await import('./analytics');
    initPostHog();
    await flush();
    expect(posthogStub.init).not.toHaveBeenCalled();
  });

  it('starts PostHog once the chunk loads when consent was given', async () => {
    setupBrowser(true);
    const { initPostHog } = await import('./analytics');
    initPostHog();
    await flush();
    releaseImport();
    await flush();
    expect(posthogStub.init).toHaveBeenCalledOnce();
    expect(posthogStub.opt_in_capturing).toHaveBeenCalledOnce();
  });

  it('honours a withdrawal that happens while the chunk is loading', async () => {
    setupBrowser(true);
    const { initPostHog, trackPageView } = await import('./analytics');
    initPostHog();
    trackPageView();
    await flush();

    // Withdrawn before the import resolves: the cookie now says no.
    document.cookie = consentCookie(false);
    window.dispatchEvent(
      new CustomEvent('consent:change', { detail: { analytics: false } }),
    );
    releaseImport();
    await flush();

    expect(posthogStub.init).not.toHaveBeenCalled();
    expect(posthogStub.opt_in_capturing).not.toHaveBeenCalled();
    expect(posthogStub.capture).not.toHaveBeenCalled();
  });
});

describe('trackSearch', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllGlobals());

  const search = { query: ' SBOM ', category: '', results: 3 };
  const searches = () =>
    (
      window as { dataLayer?: { event?: string; search_term?: string }[] }
    ).dataLayer?.filter((entry) => entry.event === 'search') ?? [];

  it('keeps nothing of a search made before consent', async () => {
    setupBrowser(false);
    const { trackSearch } = await import('./analytics');
    trackSearch(search);
    expect(searches()).toHaveLength(0);
  });

  it('records a search once, and never an email address', async () => {
    setupBrowser(true);
    const { trackSearch } = await import('./analytics');
    trackSearch(search);
    trackSearch(search);
    trackSearch({ ...search, query: 'me@example.test' });
    expect(searches().map((entry) => entry.search_term)).toEqual(['sbom']);
  });
});
