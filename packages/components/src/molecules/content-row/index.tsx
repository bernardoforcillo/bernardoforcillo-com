import type { FC } from 'react';
import { Tag } from '../../atoms/tag';
import { FOCUS_RING } from '../../primitives/focus';

export const ROW_CLASS = `content-row group px-6 md:px-10 ${FOCUS_RING}`;

type Props = {
  title: string;
  description?: string;
  meta: string;
  tags?: readonly string[];
  /** The title's heading level: `h3` when the rows sit under a section `h2`. */
  headingLevel?: 2 | 3;
};

export const ContentRow: FC<Props> = ({
  title,
  description,
  meta,
  tags,
  headingLevel = 2,
}) => {
  const Heading = headingLevel === 3 ? 'h3' : 'h2';
  return (
    <>
      <div className='flex flex-col-reverse gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8'>
        <Heading className='text-xl font-semibold tracking-[-0.035em] text-deep-blue-900 transition-colors group-hover:text-azure-radiance-700 md:text-2xl'>
          {title}
        </Heading>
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
};
