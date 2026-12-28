import { THEME_BOOTSTRAP } from '@monorepo/components';
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import interRegular from '~/assets/fonts/inter/variable-regular.woff2?url';
import { Analytics } from '~/features/analytics/analytics';
import { GTM_BOOTSTRAP } from '~/lib/gtm';
import {
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_URL,
  TITLE_DEFAULT,
} from '~/lib/seo';
import { notFoundHead } from '~/lib/seo/not-found-head';
import appCss from '~/styles/global.css?url';
import { NotFound } from '~/templates/navigation/not-found';
import { SiteShell } from '~/templates/navigation/site-shell';

export const Route = createRootRoute({
  head: ({ match }) => ({
    // There is no top-level `title` here: the head option returns only
    // { links, scripts, meta, styles }. The title lives inside `meta`, and the
    // deepest matching route's entry wins.
    meta: [
      { charSet: 'utf-8' },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1, minimum-scale=1',
      },
      { title: TITLE_DEFAULT },
      { name: 'description', content: SITE_DESCRIPTION },
      { name: 'keywords', content: SITE_KEYWORDS.join(',') },
      { name: 'author', content: SITE_NAME },
      { name: 'creator', content: SITE_NAME },
      { name: 'publisher', content: SITE_NAME },
      // Matches the dark canvas, so mobile browser chrome blends with the page.
      { name: 'theme-color', content: '#0b1120' },
      // An unknown URL (and a notFound() that bubbled up) has no leaf route to
      // describe it, so the root repeats the 404 page's head. Without it,
      // hydration would swap the prerendered title and noindex for the defaults
      // above; the later entry wins.
      // `match?.`: vite-seo calls this head without one at build time, and a
      // head that throws there costs every page its markdown twin.
      ...(match?._notFound ? (notFoundHead().meta ?? []) : []),
    ],
    // No rel="canonical" here. Links are not deduplicated across matched
    // routes, so a root canonical plus a leaf canonical emits two of them.
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'author', href: SITE_URL },
      {
        rel: 'preload',
        href: interRegular,
        as: 'font',
        type: 'font/woff2',
        crossOrigin: 'anonymous',
      },
    ],
    // Order matters: /config.js defines globalThis.__APP_CONFIG__, which the
    // inline bootstrap immediately below reads.
    scripts: [
      // First, so the theme class is set before anything paints.
      { children: THEME_BOOTSTRAP },
      { src: '/config.js' },
      { children: GTM_BOOTSTRAP },
    ],
  }),
  // A notFound() thrown from a `_default` child bubbles all the way to the
  // root, which sits outside that layout — so the screen brings its own shell.
  notFoundComponent: NotFoundScreen,
  shellComponent: RootDocument,
});

function NotFoundScreen() {
  return (
    <SiteShell>
      <NotFound />
    </SiteShell>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html
      lang='en'
      className='antialiased h-full'
      // The bootstrap script adds `dark` before hydration.
      suppressHydrationWarning
    >
      <head>
        <HeadContent />
      </head>
      <body className='relative min-h-full overflow-x-hidden bg-deep-blue-50 text-deep-blue-900 selection:bg-azure-radiance-200 selection:text-deep-blue-900'>
        {children}
        <Analytics />
        <Scripts />
      </body>
    </html>
  );
}
