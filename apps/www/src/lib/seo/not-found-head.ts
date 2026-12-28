import { pageHead } from './page-head';

/**
 * The head of the 404 page. The /404 route prerenders it; the root route
 * repeats it for the URLs the router cannot resolve in the browser.
 */
export const notFoundHead = () =>
  pageHead({
    title: 'Page not found',
    description: 'The page you were looking for does not exist.',
    path: '/404',
    noIndex: true,
  });
