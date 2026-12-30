import type { FC, ReactNode } from 'react';

type Props = {
  children: ReactNode;
  id?: string;
};

// The name of a group of rows, on the same edge as the rows below it.
export const SectionLabel: FC<Props> = ({ children, id }) => (
  <div
    id={id}
    className='px-6 pt-14 pb-1 text-base font-semibold tracking-tight text-deep-blue-900 sm:px-10'
  >
    {children}
  </div>
);
