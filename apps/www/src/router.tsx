import {
  createRouter,
  parseSearchWith,
  stringifySearchWith,
} from '@tanstack/react-router';
import { routeTree } from './routeTree.gen';

export const getRouter = () =>
  createRouter({
    routeTree,
    defaultPreload: 'intent',
    // Values in the address are plain text, which nuqs parses. The default reads
    // them as JSON: a search for "1.0" would turn into "1" while typing.
    parseSearch: parseSearchWith((value) => value),
    stringifySearch: stringifySearchWith(String),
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
