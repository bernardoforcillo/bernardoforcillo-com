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
  brand?: string;
  cta: { label: string; href: string; icon?: ReactNode };
};

const PILL_CLASS = `relative inline-flex min-h-9 items-center justify-center gap-1 rounded-lg px-2 text-[13px] font-medium transition-colors duration-200 sm:px-3 sm:text-sm ${FOCUS_RING}`;

const ACTIVE_PILL_CLASS = 'bg-deep-blue-100 text-deep-blue-900';

const INACTIVE_PILL_CLASS = 'text-deep-blue-600 hover:text-deep-blue-900';

export const Navbar: FC<Props> = ({ Link, items, brand, cta }) => {
  // The link under the pointer; a single highlight glides between them.
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <header className='sticky top-0 z-50 border-b border-deep-blue-100 bg-white/95 backdrop-blur-xl'>
      <div className='mx-auto flex max-w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-2 sm:px-6 lg:flex-nowrap lg:px-10 lg:py-4'>
        {brand && (
          <Link
            to='/'
            className={cn(
              'inline-flex items-center gap-2 rounded-sm text-sm font-semibold tracking-tight text-deep-blue-900',
              FOCUS_RING,
            )}
          >
            <span
              className='flex size-8 items-center justify-center rounded-lg bg-deep-blue-500 text-xs font-semibold tracking-tight text-white'
              aria-hidden='true'
            >
              BF
            </span>
            <span>{brand}</span>
          </Link>
        )}
        <nav
          aria-label='Main'
          className='order-3 w-full lg:order-none lg:w-auto'
        >
          <MotionConfig reducedMotion='user'>
            <ol
              className='flex items-center justify-between gap-1 sm:justify-center lg:gap-1'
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
                      transition={{
                        type: 'spring',
                        stiffness: 500,
                        damping: 40,
                      }}
                      className='absolute inset-0 rounded-xl bg-deep-blue-100/70 sm:rounded-full'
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
                      <span className='hidden xl:inline' aria-hidden='true'>
                        {el.icon}
                      </span>
                    ) : null}
                    <span className='whitespace-nowrap'>{el.label}</span>
                  </Link>
                </li>
              ))}
            </ol>
          </MotionConfig>
        </nav>

        <div className='flex shrink-0 items-center gap-2'>
          <ThemeToggle />
          <a
            href={cta.href}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'compact' }),
              cta.icon && 'size-10 p-0 sm:h-auto sm:w-auto sm:px-4.5 sm:py-2',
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
