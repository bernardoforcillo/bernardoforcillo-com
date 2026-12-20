import type { FC } from 'react';
import { Tag } from '../../atoms/tag';
import { FOCUS_RING } from '../../primitives/focus';

export const ROW_CLASS = `content-row group px-6 md:px-10 ${FOCUS_RING}`;

type Props = {
  title: string;
  description?: string;
  meta: string;
  tags?: readonly string[];
};

export const ContentRow: FC<Props> = ({ title, description, meta, tags }) => (
  <>
    <div className='flex flex-col-reverse gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8'>
      <h2 className='text-xl font-semibold tracking-[-0.035em] text-deep-blue-900 transition-colors group-hover:text-azure-radiance-700 md:text-2xl'>
        {title}
      </h2>
      <span className='shrink-0 font-mono text-xs text-deep-blue-600'>
        {meta}
      </span>
    </div>
    {description ? (
      <p className='mt-2 max-w-xl text-[15px] leading-7 text-deep-blue-600'>
        {description}
      </p>
    ) : null}
    {tags && tags.length > 0 ? (
      <ul className='mt-3 flex flex-wrap gap-2'>
        {tags.map((tag) => (
          <li key={tag}>
            <Tag>{tag}</Tag>
          </li>
        ))}
      </ul>
    ) : null}
  </>
);
