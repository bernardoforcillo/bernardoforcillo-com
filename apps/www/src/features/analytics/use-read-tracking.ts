import { type RefObject, useEffect } from 'react';
import { contentFromPath, track } from '~/lib/analytics';

/** Seconds of visible time before reaching the end counts as a read. */
export const MIN_READ_SECONDS = 30;

/**
 * Sends `article_read` once, when the reader has reached the element (the end
 * of the article) and has spent at least MIN_READ_SECONDS with the tab
 * visible. Scrolling straight to the bottom is not a read; neither is leaving
 * the tab open in the background.
 */
export const useReadTracking = (
  endRef: RefObject<Element | null>,
  /** Changes when the article changes, so a new article starts from zero. */
  pathname: string,
): void => {
  useEffect(() => {
    const end = endRef.current;
    if (!end || typeof IntersectionObserver === 'undefined') return;

    let seconds = 0;
    let reachedEnd = false;
    let sent = false;

    const maybeSend = () => {
      if (sent || !reachedEnd || seconds < MIN_READ_SECONDS) return;
      sent = true;
      track('article_read', {
        engaged_seconds: seconds,
        page_path: pathname,
        ...contentFromPath(pathname),
      });
      cleanup();
    };

    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      seconds += 1;
      maybeSend();
    }, 1000);

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        reachedEnd = true;
        maybeSend();
      }
    });
    observer.observe(end);

    function cleanup() {
      window.clearInterval(timer);
      observer.disconnect();
    }
    return cleanup;
  }, [endRef, pathname]);
};
