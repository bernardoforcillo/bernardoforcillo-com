import { SectionLabel } from '../../atoms/section-label';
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
};

export const ReadingList = ({ Link, label, items }: Props) => {
  if (items.length === 0) return null;

  return (
    <section aria-label={label}>
      <SectionLabel>
        <h2>{label}</h2>
      </SectionLabel>
      <ul className='px-2 sm:px-6'>
        {items.map((item) => (
          <li key={`${item.to}:${Object.values(item.params).join('/')}`}>
            <Link
              to={item.to}
              params={item.params}
              className={`group surface-hover grid gap-x-8 gap-y-1 rounded-[18px] px-4 py-6 sm:grid-cols-[8.5rem_1fr_auto] sm:items-baseline sm:px-5 ${FOCUS_RING}`}
            >
              <time
                dateTime={item.date}
                className='font-mono text-[13px] tabular-nums text-deep-blue-600'
              >
                {item.dateLabel}
              </time>
              <span>
                <span className='block text-lg font-semibold tracking-[-0.015em] text-deep-blue-900 transition-colors group-hover:text-azure-radiance-700'>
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
