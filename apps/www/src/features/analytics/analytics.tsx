import { useRouter } from '@tanstack/react-router';
import { type FC, useEffect } from 'react';
import {
  initPostHog,
  trackContactClicks,
  trackPageView,
} from '~/lib/analytics';

/**
 * Client-only wiring, rendered once in the root document: loads PostHog once
 * the visitor accepts analytics,
 * sends a page view for the first page and for every client-side navigation,
 * and listens for clicks on contact links. Renders nothing.
 */
export const Analytics: FC = () => {
  const router = useRouter();

  useEffect(() => {
    // Must run before the first page view, so PostHog can queue it.
    initPostHog();
    trackPageView();

    const stopContactClicks = trackContactClicks();
    const unsubscribe = router.subscribe('onResolved', (event) => {
      if (!event.fromLocation || !event.pathChanged) return;
      // The new <title> is written after the route resolves.
      setTimeout(trackPageView, 0);
    });

    return () => {
      stopContactClicks();
      unsubscribe();
    };
  }, [router]);

  return null;
};
