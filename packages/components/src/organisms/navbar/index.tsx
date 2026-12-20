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
  cta: { label: string; href: string; icon?: ReactNode };
};

const PILL_CLASS = `relative inline-flex min-h-10 min-w-10 max-[360px]:min-w-8 flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] leading-none transition-colors duration-200 sm:flex-row sm:gap-2 sm:rounded-full sm:px-3 sm:text-sm ${FOCUS_RING}`;

const ACTIVE_PILL_CLASS =
  'border-deep-blue-200 bg-white text-deep-blue-900 shadow-sm';

const INACTIVE_PILL_CLASS =
  'border-transparent text-deep-blue-600 hover:text-deep-blue-900';

export const Navbar: FC<Props> = ({ Link, items, cta }) => {
  // The link under the pointer; a single highlight glides between them.
  const [hovered, setHovered] = useState<string | null>(null);

  return (
    <header className='sticky top-3 z-50 px-2 sm:px-6'>
      <div className='mx-auto flex w-fit max-w-full items-center gap-1 rounded-[22px] border border-deep-blue-200 bg-white/90 p-1 shadow-lg shadow-deep-blue-900/5 backdrop-blur-xl sm:rounded-full sm:p-1.5'>
        <nav aria-label='Main'>
          <MotionConfig reducedMotion='user'>
            <ol
              className='flex items-center sm:gap-1'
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
                    {el.icon ? <span aria-hidden='true'>{el.icon}</span> : null}
                    <span
                      className={el.icon ? 'sr-only sm:not-sr-only' : undefined}
                    >
                      {el.label}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </MotionConfig>
        </nav>

        <div className='flex shrink-0 items-center gap-1 border-l border-deep-blue-200 pl-1'>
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
