import type { ComponentProps } from 'react';
import { cn } from '../../primitives/cn';

export const Article = ({ className, ...props }: ComponentProps<'article'>) => (
  <article
    {...props}
    className={cn('mx-auto max-w-[68ch] px-6 pt-2 pb-16 md:px-0', className)}
  />
);
