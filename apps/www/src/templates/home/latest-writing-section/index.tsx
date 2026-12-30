import { FOCUS_RING } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import type { WritingItem } from '~/content/lib';
import { formatDay } from '~/lib/group-by-day';
import { titleTransition } from '~/lib/title-transition';
import { RowList } from '../row-list';

const titleOf = (item: WritingItem) =>
  titleTransition(Object.values(item.params).at(-1) ?? '');

export const LatestWritingSection = ({
  items,
}: {
  items: readonly WritingItem[];
}) => {
  const [newest, ...others] = items;
  if (!newest) return null;

  return (
    <section
      aria-label='Latest writing'
      className='px-6 py-10 sm:px-10 sm:py-12'
    >
      <div className='flex items-center justify-between gap-4'>
        <h2 className='text-base font-semibold tracking-tight'>
          Latest writing
        </h2>
        <Link
          to='/blog'
          className={`${FOCUS_RING} inline-flex items-center gap-1 rounded-full text-sm text-deep-blue-600 hover:text-azure-radiance-700`}
        >
          Read the blog{' '}
          <ArrowUpRight size={14} className='arrow-nudge' aria-hidden='true' />
        </Link>
      </div>
      <Link
        to={newest.to}
        params={newest.params}
        className={`group mt-6 mb-6 block rounded-2xl ${FOCUS_RING}`}
      >
        <h3
          style={titleOf(newest)}
          className='text-[clamp(1.6rem,6.4vw,2.25rem)] font-medium leading-[1.14] tracking-[-0.03em] text-balance transition-colors group-hover:text-azure-radiance-700'
        >
          {newest.title}
        </h3>
        <p className='mt-3 max-w-xl text-base leading-relaxed text-deep-blue-600'>
          {newest.description}
        </p>
        <p className='mt-3 text-[13px] text-deep-blue-600'>
          <time dateTime={newest.date}>{formatDay(newest.date)}</time>
        </p>
      </Link>
      <RowList
        rows={others.map((item) => ({
          key: `${item.to}:${Object.values(item.params).join('/')}`,
          content: (
            <Link
              to={item.to}
              params={item.params}
              className={`relative flex items-baseline justify-between gap-6 rounded-2xl px-3 py-2.5 ${FOCUS_RING}`}
            >
              <h3
                style={titleOf(item)}
                className='min-w-0 text-base font-medium leading-snug tracking-tight text-pretty'
              >
                {item.title}
              </h3>
              <time
                dateTime={item.date}
                className='shrink-0 text-[13px] text-deep-blue-600'
              >
                {formatDay(item.date)}
              </time>
            </Link>
          ),
        }))}
      />
    </section>
  );
};
