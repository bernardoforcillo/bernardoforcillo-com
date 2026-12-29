import type { CSSProperties } from 'react';
import { FOCUS_RING } from '../../primitives/focus';
import type { LinkComponent } from '../../primitives/link';

type Item = {
  to: string;
  params: Record<string, string>;
  title: string;
  description: string;
  date: string;
  dateLabel: string;
  kind: string;
  /** Styles for the title alone, e.g. its view transition name. */
  titleStyle?: CSSProperties;
};

type Props = {
  Link: LinkComponent;
  label: string;
  items: readonly Item[];
  allHref?: string;
};

export const ReadingList = ({ Link, label, items, allHref }: Props) => {
  if (items.length === 0) return null;

  return (
    <section aria-label={label} className='px-6 py-10 sm:px-10 sm:py-12'>
      <div className='flex flex-wrap items-center justify-between gap-4 pb-2'>
        <div>
          <h2 className='text-base font-semibold tracking-tight'>{label}</h2>
        </div>
        {allHref && (
          <Link
            to={allHref}
            className={`${FOCUS_RING} inline-flex items-center gap-1 rounded-full text-sm text-deep-blue-600 transition-colors hover:text-azure-radiance-700`}
          >
            Read the blog{' '}
            <svg
              className='arrow-nudge'
              aria-hidden='true'
              width={14}
              height={14}
              viewBox='0 0 24 24'
              fill='none'
              stroke='currentColor'
              strokeWidth={2}
              strokeLinecap='round'
              strokeLinejoin='round'
            >
              <path d='M7 7h10v10M7 17 17 7' />
            </svg>
          </Link>
        )}
      </div>
      <ul>
        {items.map((item) => (
          <li key={`${item.to}:${Object.values(item.params).join('/')}`}>
            <Link
              to={item.to}
              params={item.params}
              className={`group surface-hover flex flex-col-reverse gap-x-6 gap-y-1 py-3.5 sm:flex-row sm:items-baseline sm:justify-between ${FOCUS_RING}`}
            >
              <div className='min-w-0'>
                <h3
                  style={item.titleStyle}
                  className='text-[15px] font-medium tracking-tight text-deep-blue-900'
                >
                  {item.title}
                </h3>
                <p className='mt-0.5 line-clamp-2 text-sm leading-normal text-deep-blue-600 sm:line-clamp-1'>
                  {item.description}
                </p>
              </div>
              <p className='shrink-0 text-[13px] text-deep-blue-600 sm:text-right'>
                <time dateTime={item.date}>{item.dateLabel}</time>
                <span className='sm:hidden'> · </span>
                <span className='lowercase sm:mt-0.5 sm:block'>
                  {item.kind}
                </span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
