import type { CaptureResult, PostHog } from 'posthog-js';
import { CONSENT_CHANGE_EVENT, readConsent } from './consent';

/**
 * One place to record what visitors do. Every event goes to two tools:
 *
 * - Google Analytics 4, through the GTM dataLayer. GTM is loaded only after the
 *   visitor accepts analytics, so a push before that is either replayed when it
 *   loads or never leaves the page.
 * - PostHog (EU cloud), with its own cookie and session replay. Like GTM it
 *   is loaded only after the visitor accepts analytics; before that, and after
 *   a refusal, nothing is sent to it at all.
 *
 * Event names are snake_case and the same in both tools. Page views are sent
 * here on every route change, so the GA4 Google tag must not send its own
 * (send_page_view=false) and enhanced measurement must not track history
 * changes, or every page counts twice.
 *
 * The words of a blog search are part of its address (`/blog?q=`). They are
 * taken out of every address sent, and recorded only by the `search` event.
 */

export type ContentType =
  | 'home'
  | 'blog'
  | 'blog_category'
  | 'blog_post'
  | 'notes'
  | 'note'
  | 'projects'
  | 'project'
  | 'page';

export type ContentContext = {
  content_type: ContentType;
  /** Blog category slug, only on blog pages below /blog. */
  content_category?: string;
  /** Slug of the post, note or project being read. */
  content_slug?: string;
};

export type AnalyticsEvent =
  | 'page_view'
  | 'article_read'
  | 'contact_click'
  | 'search';

type Params = Record<string, string | number | boolean | undefined>;

/**
 * Every parameter any event can carry. GTM merges dataLayer pushes into one
 * state, so a push that leaves one out would inherit the previous event's
 * value; each push sets all of them, undefined when they do not apply.
 */
const DATA_LAYER_KEYS = [
  'page_location',
  'page_path',
  'page_title',
  'content_type',
  'content_category',
  'content_slug',
  'link_location',
  'engaged_seconds',
  'search_term',
  'results_count',
] as const;

/** Classifies a pathname. Pure, so it can be tested without a browser. */
export const contentFromPath = (pathname: string): ContentContext => {
  const parts = pathname.split('/').filter(Boolean);
  const [section, first, second] = parts;

  if (parts.length === 0) return { content_type: 'home' };

  switch (section) {
    case 'blog':
      if (!first) return { content_type: 'blog' };
      if (first === 'categories') return { content_type: 'blog' };
      if (!second) {
        return { content_type: 'blog_category', content_category: first };
      }
      return {
        content_type: 'blog_post',
        content_category: first,
        content_slug: second,
      };
    case 'notes':
      return first
        ? { content_type: 'note', content_slug: first }
        : { content_type: 'notes' };
    case 'projects':
      return first
        ? { content_type: 'project', content_slug: first }
        : { content_type: 'projects' };
    default:
      return { content_type: 'page' };
  }
};

/** The query parameter that holds the words of a search. */
const SEARCH_PARAM = 'q';

/** An address without the words searched for. */
export const withoutSearch = (href: string): string => {
  // Not an address: empty, or PostHog's "$direct".
  if (!URL.canParse(href)) return href;
  const url = new URL(href);
  if (!url.searchParams.has(SEARCH_PARAM)) return href;
  url.searchParams.delete(SEARCH_PARAM);
  return url.href;
};

const REFERRER_KEYS = [
  '$referrer',
  '$initial_referrer',
  '$session_entry_referrer',
];

/** PostHog masks the address of the page by itself, but not where it came from. */
export const cleanReferrers = (
  event: CaptureResult | null,
): CaptureResult | null => {
  for (const props of [event?.properties, event?.$set, event?.$set_once]) {
    for (const key of REFERRER_KEYS) {
      if (typeof props?.[key] === 'string') {
        props[key] = withoutSearch(props[key]);
      }
    }
  }
  return event;
};

/** Builds the dataLayer entry for an event, with every known key present. */
export const toDataLayerEntry = (
  event: AnalyticsEvent,
  params: Params,
): Record<string, unknown> => {
  const entry: Record<string, unknown> = { event };
  for (const key of DATA_LAYER_KEYS) entry[key] = params[key];
  return entry;
};

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  __APP_CONFIG__?: { POSTHOG_KEY?: string; POSTHOG_HOST?: string };
};

const DEFAULT_POSTHOG_HOST = 'https://eu.i.posthog.com';

let posthog: PostHog | null = null;
let posthogLoading = false;
/** Events captured before PostHog finished loading, replayed in order. */
const pending: Array<[string, Params]> = [];

const toPostHogName = (event: AnalyticsEvent): string =>
  event === 'page_view' ? '$pageview' : event;

const sendToPostHog = (event: AnalyticsEvent, params: Params): void => {
  const name = toPostHogName(event);
  if (posthog) posthog.capture(name, params);
  else if (posthogLoading) pending.push([name, params]);
};

/** Records an event in both tools. Safe to call during prerender: it no-ops. */
export const track = (event: AnalyticsEvent, params: Params = {}): void => {
  if (typeof window === 'undefined') return;
  const w = window as AnalyticsWindow;
  w.dataLayer = w.dataLayer || [];
  // Google's tags otherwise read the address of the page by themselves.
  w.gtag?.('set', {
    page_location: withoutSearch(w.location.href),
    page_referrer: withoutSearch(document.referrer),
  });
  w.dataLayer.push(toDataLayerEntry(event, params));
  sendToPostHog(event, params);
};

const pageViewParams = (): Params => {
  const { href, pathname } = window.location;
  return {
    page_location: withoutSearch(href),
    page_path: pathname,
    page_title: document.title,
    ...contentFromPath(pathname),
  };
};

export const trackPageView = (): void => track('page_view', pageViewParams());

let lastSearch = '';

/**
 * Records what was searched on the blog, once in a row for the same words.
 * An email address is never recorded: it is not a search, but a slip. Nor is
 * anything before consent: the dataLayer would hand it over once accepted.
 */
export const trackSearch = ({
  query,
  category,
  results,
}: { query: string; category: string; results: number }): void => {
  if (readConsent()?.analytics !== true) return;
  const term = query.trim().toLowerCase().slice(0, 100);
  if (!term || term.includes('@') || term === lastSearch) return;
  lastSearch = term;
  track('search', {
    search_term: term,
    results_count: results,
    page_path: '/blog',
    content_type: 'blog',
    content_category: category || undefined,
  });
};

/**
 * Loads PostHog in its own chunk, so the main bundle does not carry it.
 * `capturePage` records the current page too: true when the visitor has just
 * accepted, since that page view was sent before PostHog existed.
 */
const loadPostHog = async (
  key: string,
  capturePage: boolean,
): Promise<void> => {
  if (posthog || posthogLoading) return;
  posthogLoading = true;
  const w = window as AnalyticsWindow;

  try {
    const { default: instance } = await import('posthog-js');
    // The visitor may have withdrawn while the chunk was downloading; the
    // withdrawal handler had no instance to stop, so honour it here.
    if (readConsent()?.analytics !== true) {
      pending.length = 0;
      return;
    }
    instance.init(key, {
      api_host: w.__APP_CONFIG__?.POSTHOG_HOST || DEFAULT_POSTHOG_HOST,
      ui_host: 'https://eu.posthog.com',
      defaults: '2026-08-30',
      // Page views are sent by trackPageView with the content context.
      capture_pageview: false,
      capture_performance: { web_vitals: true },
      capture_pageleave: true,
      // After a withdrawal PostHog stops storing anything in the browser.
      opt_out_persistence_by_default: true,
      person_profiles: 'identified_only',
      // Masks the words searched for in addresses, recordings included.
      mask_personal_data_properties: true,
      custom_personal_data_properties: [SEARCH_PARAM],
      before_send: cleanReferrers,
    });
    // A visitor who withdrew once and accepts again was stored as opted out.
    if (instance.get_explicit_consent_status() !== 'granted') {
      instance.opt_in_capturing();
    }
    instance.startSessionRecording();

    posthog = instance;
    if (capturePage) instance.capture('$pageview', pageViewParams());
    for (const [name, params] of pending.splice(0)) {
      instance.capture(name, params);
    }
  } catch {
    // Blocked by an extension or offline: GA4 still works on its own.
    pending.length = 0;
  } finally {
    posthogLoading = false;
  }
};

let consentListenerAdded = false;

/**
 * Starts PostHog if the visitor has accepted analytics, and follows later
 * changes of mind: loads it on acceptance, stops it on withdrawal. Does
 * nothing without a POSTHOG_KEY (dev, tests and prerender).
 */
export const initPostHog = (): void => {
  if (typeof window === 'undefined') return;
  const key = (window as AnalyticsWindow).__APP_CONFIG__?.POSTHOG_KEY;
  if (!key) return;

  // loadPostHog marks itself as loading before its first await, so a page
  // view tracked right after this call is queued rather than dropped.
  if (readConsent()?.analytics === true) void loadPostHog(key, false);

  if (consentListenerAdded) return;
  consentListenerAdded = true;
  window.addEventListener(CONSENT_CHANGE_EVENT, (event) => {
    const { analytics } = (event as CustomEvent<{ analytics: boolean }>).detail;
    if (analytics) {
      if (!posthog) {
        void loadPostHog(key, true);
      } else if (posthog.get_explicit_consent_status() !== 'granted') {
        posthog.opt_in_capturing();
        posthog.startSessionRecording();
        posthog.capture('$pageview', pageViewParams());
      }
    } else if (posthog) {
      posthog.stopSessionRecording();
      posthog.opt_out_capturing();
    }
  });
};

/** Reports a click on any mailto: link, wherever it is on the page. */
export const trackContactClicks = (): (() => void) => {
  const onClick = (event: MouseEvent) => {
    const target = event.target as Element | null;
    const link = target?.closest?.('a[href^="mailto:"]');
    if (!link) return;
    track('contact_click', {
      link_location: linkLocation(link),
      page_path: window.location.pathname,
      ...contentFromPath(window.location.pathname),
    });
  };
  document.addEventListener('click', onClick, { capture: true });
  return () =>
    document.removeEventListener('click', onClick, { capture: true });
};

/** Where on the page a link sits: an explicit marker, else the landmark. */
const linkLocation = (link: Element): string => {
  const marked = link.closest<HTMLElement>('[data-analytics-location]');
  if (marked?.dataset.analyticsLocation)
    return marked.dataset.analyticsLocation;
  if (link.closest('header, nav')) return 'header';
  if (link.closest('footer')) return 'footer';
  return 'body';
};
