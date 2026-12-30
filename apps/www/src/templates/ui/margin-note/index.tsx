import type { ReactNode } from 'react';

type Props = { children: ReactNode; className?: string };

/**
 * A line above a block, in a `relative` parent. On a wide screen it hangs in
 * the margin and stays in view until the end of the block.
 */
export const MarginNote = ({ children, className = '' }: Props) => (
  <div className='lg:absolute lg:inset-y-0 lg:right-full lg:mr-8'>
    <div
      className={`text-[13px] text-deep-blue-600 lg:sticky lg:top-24 lg:text-right lg:whitespace-nowrap ${className}`}
    >
      {children}
    </div>
  </div>
);
