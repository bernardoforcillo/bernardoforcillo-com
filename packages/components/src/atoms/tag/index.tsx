import type { ComponentProps } from 'react';
import { cn } from '../../primitives/cn';

export const Tag = ({ className, ...props }: ComponentProps<'span'>) => (
  <span
    {...props}
    className={cn(
      'rounded-full border border-deep-blue-200 bg-white px-2.5 py-0.5 text-xs text-deep-blue-600',
      className,
    )}
  />
);
