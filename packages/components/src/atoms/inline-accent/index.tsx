import type { ReactNode } from 'react';

export const InlineAccent = ({
  children,
  icon,
}: {
  children: ReactNode;
  icon?: ReactNode;
}) => (
  <span className='whitespace-nowrap font-medium text-azure-radiance-700'>
    {children}
    {icon}
  </span>
);
