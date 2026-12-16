import { SectionLabel } from '../../atoms/section-label';
import { FOCUS_RING } from '../../primitives/focus';
import type { LinkComponent } from '../../primitives/link';

type Item = {
  href: string;
  params?: Record<string, string>;
  key: string;
  title: string;
  description: string;
  metadata?: readonly string[];
};

type Props = {
  Link: LinkComponent;
  items: readonly Item[];
  title: string;
  allHref: string;
  allLabel: string;
};

export const FeatureGrid = ({
  Link,
  items,
  title,
  allHref,
  allLabel,
}: Props) => {
  if (items.length === 0) return null;

  return (
    <section aria-label={title}>
      <SectionLabel>
        <h2>{title}</h2>
      </SectionLabel>
      <ul className='grid gap-4 px-4 sm:grid-cols-2 sm:px-10'>
        {items.map((item) => (
          <li key={item.key} className='min-w-0 sm:only:col-span-2'>
            <Link
              to={item.href}
              params={item.params}
              className={`group flex h-full min-h-[260px] flex-col justify-between rounded-[28px] border border-deep-blue-100 bg-white p-7 transition-transform duration-300 motion-safe:hover:-translate-y-1 motion-reduce:transition-none sm:p-9 ${FOCUS_RING}`}
            >
              <div>
                <div className='flex items-baseline gap-3'>
                  <h3 className='text-[clamp(1.75rem,4vw,2.5rem)] font-semibold leading-tight tracking-[-0.045em] text-deep-blue-900'>
                    {item.title}
                  </h3>
                  <span
                    aria-hidden='true'
                    className='text-xl text-azure-radiance-600 transition-transform duration-300 motion-safe:group-hover:translate-x-1 motion-safe:group-hover:-translate-y-1 motion-reduce:transition-none'
                  >
                    ↗
                  </span>
                </div>
                <p className='mt-3 max-w-[52ch] text-[15px] leading-[1.6] text-deep-blue-600'>
                  {item.description}
                </p>
              </div>
              {item.metadata?.length ? (
                <div className='mt-10 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-deep-blue-600'>
                  {item.metadata.map((value) => (
                    <span key={value}>{value}</span>
                  ))}
                </div>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
      <div className='px-6 pt-6 sm:px-10'>
        <Link
          to={allHref}
          className={`group inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-azure-radiance-700 ${FOCUS_RING}`}
        >
          {allLabel}
          <span aria-hidden='true'>→</span>
        </Link>
      </div>
    </section>
  );
};
