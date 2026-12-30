import { FOCUS_RING } from '@monorepo/components';
import type { ReactNode } from 'react';

type Props = {
  title: string;
  text: string;
  /** Drawn before the title. */
  icon?: ReactNode;
  /** A short fact before the plus. */
  meta?: ReactNode;
  children: ReactNode;
};

/**
 * A row that opens in place. A plain <details>: it works before the page is
 * live, and the browser's own search finds what is inside.
 */
export const Disclosure = ({ title, text, icon, meta, children }: Props) => (
  <details className='disclosure'>
    <summary
      className={`flex cursor-pointer items-start gap-4 rounded-2xl py-5 ${FOCUS_RING}`}
    >
      {icon}
      <div className='min-w-0 grow'>
        <h3 className='text-[clamp(1.25rem,5vw,1.5rem)] font-medium leading-tight tracking-[-0.022em]'>
          {title}
        </h3>
        <p className='mt-1.5 max-w-lg text-[15px] leading-normal text-deep-blue-600'>
          {text}
        </p>
      </div>
      <span className='mt-1.5 ml-2 flex shrink-0 items-center gap-3 text-[13px] text-deep-blue-600'>
        {meta}
        <svg viewBox='0 0 12 12' aria-hidden='true' className='disclosure-mark'>
          <path d='M1 6h10' />
          <path d='M6 1v10' className='disclosure-bar' />
        </svg>
      </span>
    </summary>
    {children}
  </details>
);
