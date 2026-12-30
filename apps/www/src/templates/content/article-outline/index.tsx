import { FOCUS_RING } from '@monorepo/components';
import { MotionConfig, motion } from 'motion/react';
import { useEffect, useId, useState } from 'react';

type Section = { id: string; label: string };
type Props = { sections: readonly Section[] };

/** Where a heading counts as reached: just under the floating nav. */
const READING_LINE = 160;

/** The section being read: the last one whose heading has gone past the top. */
const useCurrentSection = (sections: readonly Section[]) => {
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const passed = sections.filter(({ id }) => {
        const heading = document.getElementById(id);
        return heading && heading.getBoundingClientRect().top < READING_LINE;
      });
      setCurrent(passed.at(-1)?.id ?? null);
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [sections]);

  return current;
};

/** The contents in the margin of a wide screen, following the reader. */
export const MarginOutline = ({ sections }: Props) => {
  const marker = useId();
  const current = useCurrentSection(sections);
  return (
    <div className='absolute inset-y-0 right-full hidden w-52 min-[1200px]:block'>
      <nav
        aria-label='On this page'
        className='sticky top-28 max-h-[calc(100vh-9rem)] overflow-y-auto py-1 pl-1'
      >
        <MotionConfig reducedMotion='user'>
          <ul className='border-l border-deep-blue-200'>
            {sections.map(({ id, label }) => (
              <li key={id} className='relative'>
                {current === id ? (
                  <motion.span
                    layoutId={marker}
                    aria-hidden='true'
                    transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                    className='absolute inset-y-1 -left-px w-0.5 rounded-full bg-deep-blue-900'
                  />
                ) : null}
                <a
                  href={`#${id}`}
                  aria-current={current === id ? 'location' : undefined}
                  className={`block rounded-sm py-1.5 pl-4 text-[13px] leading-snug transition-colors hover:text-deep-blue-900 aria-[current]:text-deep-blue-900 text-deep-blue-600 ${FOCUS_RING}`}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </MotionConfig>
      </nav>
    </div>
  );
};

/** The same contents where there is no margin: closed, above the text. */
export const InlineOutline = ({ sections }: Props) => (
  <details className='disclosure mb-8 rounded-2xl bg-deep-blue-50 px-5 min-[1200px]:hidden'>
    <summary
      className={`-mx-5 flex cursor-pointer items-center justify-between rounded-2xl px-5 py-4 text-[15px] font-medium ${FOCUS_RING}`}
    >
      On this page
      <svg viewBox='0 0 12 12' aria-hidden='true' className='disclosure-mark'>
        <path d='M1 6h10' />
        <path d='M6 1v10' className='disclosure-bar' />
      </svg>
    </summary>
    <nav aria-label='On this page' className='pb-4'>
      <ul>
        {sections.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className={`block rounded-sm py-2 text-[15px] leading-snug text-deep-blue-700 hover:text-deep-blue-900 ${FOCUS_RING}`}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  </details>
);
