import type { ComponentProps } from 'react';
import { cn } from '../../primitives/cn';

export const Article = ({ className, ...props }: ComponentProps<'article'>) => (
  <article {...props} className={cn('px-6 pt-2 pb-16 md:px-10', className)} />
);
