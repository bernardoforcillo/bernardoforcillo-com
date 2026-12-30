import { FOCUS_RING } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import type { Post } from '~/content';
import { readingMinutes } from '~/lib/reading-time';
import { titleTransition } from '~/lib/title-transition';

type Props = {
  post: Post;
  /** The title, when it is not plain text. */
  title?: ReactNode;
  description?: ReactNode;
  /** False where the same title is on the page a second time. */
  morph?: boolean;
};

/** One article in a `RowList`. */
export const ArticleRow = ({
  post,
  title = post.title,
  description,
  morph = true,
}: Props) => (
  <Link
    to='/blog/$categorySlug/$postSlug'
    params={{ categorySlug: post.categorySlug, postSlug: post.postSlug }}
    className={`relative flex items-baseline justify-between gap-6 rounded-2xl px-3 py-2.5 ${FOCUS_RING}`}
  >
    <div className='min-w-0'>
      <p
        style={morph ? titleTransition(post.postSlug) : undefined}
        className='text-base font-medium leading-snug tracking-tight text-pretty'
      >
        {title}
      </p>
      {description ? (
        <p className='mt-1 text-sm leading-normal text-deep-blue-600'>
          {description}
        </p>
      ) : null}
    </div>
    <ReadingTime post={post} />
  </Link>
);

export const ReadingTime = ({ post }: { post: Post }) => (
  <span className='shrink-0 text-[13px] text-deep-blue-600'>
    {readingMinutes(post.content)} min
  </span>
);
