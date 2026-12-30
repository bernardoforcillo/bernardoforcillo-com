import type { FC } from 'react';
import { FOCUS_RING } from '../../primitives/focus';
import type { LinkComponent } from '../../primitives/link';

export type Crumb = {
  name: string;
  /** Root-relative path. */
  path: string;
};

type Props = {
  Link: LinkComponent;
  /** The trail below Home; the last item is the current page. */
  trail: Crumb[];
  /** Leaves the current page to screen readers, above its own title. */
  hideCurrent?: boolean;
};

const CRUMB_CLASS = `rounded-sm text-deep-blue-600 underline-offset-4 hover:text-deep-blue-900 hover:underline ${FOCUS_RING}`;

export const Breadcrumbs: FC<Props> = ({
  Link,
  trail,
  hideCurrent = false,
}) => {
  const crumbs: Crumb[] = [{ name: 'Home', path: '/' }, ...trail];

  return (
    <nav aria-label='Breadcrumb'>
      <ol className='flex flex-wrap items-center gap-x-2 gap-y-1 text-sm'>
        {crumbs.map((crumb, index) => {
          const isCurrent = index === crumbs.length - 1;
          return (
            <li
              key={crumb.path}
              className={
                isCurrent && hideCurrent ? 'sr-only' : 'flex items-center gap-2'
              }
            >
              {isCurrent ? (
                <span aria-current='page' className='text-deep-blue-900'>
                  {crumb.name}
                </span>
              ) : (
                <>
                  {/* Exact: the router would otherwise mark every ancestor
                      crumb aria-current, leaving several "current pages". */}
                  <Link
                    to={crumb.path}
                    activeOptions={{ exact: true }}
                    className={CRUMB_CLASS}
                  >
                    {crumb.name}
                  </Link>
                  {hideCurrent && index === crumbs.length - 2 ? null : (
                    <span aria-hidden='true' className='text-deep-blue-300'>
                      /
                    </span>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
