import type { FC } from 'react';
import { Tag } from '../../atoms/tag';
import { FOCUS_RING } from '../../primitives/focus';

export const ROW_CLASS = `content-row group mx-6 md:mx-10 ${FOCUS_RING}`;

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
        <Heading className='text-[15px] font-medium tracking-tight text-deep-blue-900'>
          {title}
        </Heading>
        <span className='shrink-0 text-[13px] tabular-nums text-deep-blue-600'>
          {meta}
        </span>
      </div>
      {description ? (
        <p className='mt-0.5 max-w-[32rem] text-sm leading-normal text-deep-blue-600'>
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
