import type { CSSProperties } from 'react';

/** Pairs a title in a list with the same title on its own page. */
export const titleTransition = (slug: string): CSSProperties => ({
  viewTransitionName: `title-${slug}`,
  viewTransitionClass: 'title',
});
