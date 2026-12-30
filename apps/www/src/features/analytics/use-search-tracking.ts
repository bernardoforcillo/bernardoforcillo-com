import { useEffect, useRef } from 'react';
import { trackSearch } from '~/lib/analytics';

/** A pause this long means the words are complete, not halfway typed. */
const SETTLED_MS = 1500;

export type SearchState = {
  query: string;
  /** Slug of the chosen category, empty for all of them. */
  category: string;
  results: number;
};

/**
 * Sends `search` once the visitor stops typing, or as they leave the page for
 * a result before that.
 */
export const useSearchTracking = ({
  query,
  category,
  results,
}: SearchState): void => {
  const latest = useRef<SearchState>({ query, category, results });

  useEffect(() => {
    latest.current = { query, category, results };
    const timer = window.setTimeout(
      () => trackSearch(latest.current),
      SETTLED_MS,
    );
    return () => window.clearTimeout(timer);
  }, [query, category, results]);

  useEffect(() => () => trackSearch(latest.current), []);
};
