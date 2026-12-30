import { MotionConfig, motion } from 'motion/react';
import { type FC, type ReactNode, useState } from 'react';
import { buttonVariants } from '../../atoms/button';
import { ThemeToggle } from '../../atoms/theme-toggle';
import { cn } from '../../primitives/cn';
import { FOCUS_RING } from '../../primitives/focus';
import type { LinkComponent, NavItem } from '../../primitives/link';

type Props = {
  Link: LinkComponent;
  items: NavItem[];
  /** The current path; the active pill slides to the item that owns it. */
  pathname?: string;
  cta: { label: string; href: string; icon?: ReactNode };
};

const PILL_CLASS = `relative inline-flex min-h-9 min-w-9 items-center justify-center gap-1 rounded-full px-1.5 text-[13px] font-medium transition-colors duration-200 sm:px-3 sm:text-sm ${FOCUS_RING}`;

const ACTIVE_PILL_CLASS = 'text-deep-blue-900';

const INACTIVE_PILL_CLASS = 'text-deep-blue-600 hover:text-deep-blue-900';

const isActive = (item: NavItem, pathname: string | undefined) =>
  pathname === item.to ||
  (!item.exact && Boolean(pathname?.startsWith(`${item.to}/`)));

const SLIDE = { type: 'spring', stiffness: 500, damping: 40 } as const;

export const Navbar: FC<Props> = ({ Link, items, pathname, cta }) => {
  // The link under the pointer; a single highlight glides between them.
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <header className='site-nav nav-pill sticky top-3 z-50 mx-auto mt-3 w-fit max-w-[calc(100%_-_16px)] sm:top-5 sm:mt-5'>
      <div className='flex max-w-full items-center gap-1 p-1.5 sm:gap-2 sm:p-2'>
        <nav aria-label='Main' className='min-w-0'>
          <MotionConfig reducedMotion='user'>
            <ol
              className='flex items-center gap-0.5 sm:gap-1'
              onMouseLeave={() => setHovered(null)}
            >
              {items.map((el) => (
                <li
                  key={el.to}
                  className='relative'
                  onMouseEnter={() => setHovered(el.to)}
                >
                  {hovered === el.to ? (
                    <motion.span
                      layoutId='nav-hover'
                      aria-hidden='true'
                      transition={SLIDE}
                      className='absolute inset-0 rounded-full bg-deep-blue-200/60'
                    />
                  ) : null}
                  {isActive(el, pathname) ? (
                    <motion.span
                      layoutId='nav-active'
                      // The bar is sticky: only its own changes should animate,
                      // not the page scrolling to the top under it.
                      layoutDependency={pathname}
                      aria-hidden='true'
                      transition={SLIDE}
                      className='nav-pill-active absolute inset-0 rounded-full'
                    />
                  ) : null}
                  <Link
                    to={el.to}
                    activeOptions={{ exact: el.exact ?? false }}
                    className={PILL_CLASS}
                    activeProps={{ className: ACTIVE_PILL_CLASS }}
                    inactiveProps={{ className: INACTIVE_PILL_CLASS }}
                  >
                    {el.icon ? (
                      <span
                        className='inline-flex sm:hidden'
                        aria-hidden='true'
                      >
                        {el.icon}
                      </span>
                    ) : null}
                    <span
                      className={
                        el.icon
                          ? 'sr-only sm:not-sr-only sm:whitespace-nowrap'
                          : 'whitespace-nowrap'
                      }
                    >
                      {el.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </MotionConfig>
        </nav>

        <div className='flex shrink-0 items-center gap-1 sm:gap-2'>
          <ThemeToggle />
          <a
            href={cta.href}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'compact' }),
              cta.icon && 'size-9 p-0 sm:h-auto sm:w-auto sm:px-4.5 sm:py-2',
            )}
          >
            {cta.icon ? (
              <>
                <span aria-hidden='true' className='sm:hidden'>
                  {cta.icon}
                </span>
                <span className='sr-only sm:not-sr-only'>{cta.label}</span>
              </>
            ) : (
              cta.label
            )}
          </a>
        </div>
      </div>
    </header>
  );
};
