import { createRouter } from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';

export const getRouter = () =>
  createRouter({
    routeTree,
    defaultPreload: 'intent',
    scrollRestoration: true,
    // Anchors scroll smoothly; a new page starts where it should at once.
    scrollRestorationBehavior: 'instant',
    // Only a change of page is worth a transition: a reload of the same one, or
    // a jump to an anchor, would freeze the page for nothing.
    defaultViewTransition: {
      types: ({ fromLocation, pathChanged }) =>
        fromLocation && pathChanged ? ['page'] : false,
    },
  });
