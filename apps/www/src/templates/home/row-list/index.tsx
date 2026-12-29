import { MotionConfig, motion } from 'motion/react';
import { type ReactNode, useId, useState } from 'react';

type Row = { key: string; content: ReactNode };

/** Rows that share one highlight: it glides to the row under the pointer. */
export const RowList = ({ rows }: { rows: readonly Row[] }) => {
  const id = useId();
  const [hovered, setHovered] = useState<string | null>(null);
  return (
    <MotionConfig reducedMotion='user'>
      <ul className='-mx-3 grid' onMouseLeave={() => setHovered(null)}>
        {rows.map(({ key, content }) => (
          <li
            key={key}
            className='relative'
            onMouseEnter={() => setHovered(key)}
          >
            {hovered === key ? (
              <motion.span
                layoutId={id}
                aria-hidden='true'
                transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                className='absolute inset-0 rounded-2xl bg-deep-blue-50'
              />
            ) : null}
            {content}
          </li>
        ))}
      </ul>
    </MotionConfig>
  );
};

export const ROW_CLASS =
  'group relative grid grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-3.5 rounded-2xl px-3 py-3';
