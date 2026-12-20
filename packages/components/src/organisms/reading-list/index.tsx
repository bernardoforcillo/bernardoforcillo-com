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
      <div className='flex flex-wrap items-center justify-between gap-4 border-b border-deep-blue-200 pb-4'>
        <div>
          <h2 className='text-lg font-semibold tracking-tight'>{label}</h2>
        </div>
        {allHref && (
          <Link
            to={allHref}
            className={`${FOCUS_RING} inline-flex items-center rounded-full text-sm font-medium hover:bg-deep-blue-50`}
          >
            Read the blog ↗
          </Link>
        )}
      </div>
      <ul className='divide-y divide-deep-blue-200'>
        {items.map((item) => (
          <li key={`${item.to}:${Object.values(item.params).join('/')}`}>
            <Link
              to={item.to}
              params={item.params}
              className={`group surface-hover grid gap-x-8 gap-y-2 py-5 sm:grid-cols-[6.5rem_1fr_auto] sm:items-baseline sm:px-2 ${FOCUS_RING}`}
            >
              <time
                dateTime={item.date}
                className='font-mono text-[13px] tabular-nums text-deep-blue-600'
              >
                {item.dateLabel}
              </time>
              <span>
                <span className='block text-base font-semibold tracking-tight text-deep-blue-900 transition-colors group-hover:text-azure-radiance-700'>
                  {item.title}
                </span>
                <span className='mt-1 block text-sm leading-[1.55] text-deep-blue-600'>
                  {item.description}
                </span>
              </span>
              <span className='font-mono text-[13px] lowercase text-deep-blue-600'>
                {item.kind}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
};
