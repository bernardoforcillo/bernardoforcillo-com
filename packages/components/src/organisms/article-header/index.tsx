import type { CSSProperties, FC, ReactNode } from 'react';
import { Breadcrumbs, type Crumb } from '../../molecules/breadcrumbs';
import type { LinkComponent } from '../../primitives/link';

type Props = {
  Link: LinkComponent;
  trail: Crumb[];
  title: string;
  /** Styles for the title alone, e.g. its view transition name. */
  titleStyle?: CSSProperties;
  description: string;
  /** ISO date. */
  date: string;
  /** Human date, already formatted. */
  dateLabel: string;
  /** Last substantive revision. */
  updated?: { date: string; label: string };
  minutes?: number;
  tags?: readonly string[];
  /** Extra controls under the meta line, e.g. repository links. */
  actions?: ReactNode;
};

// Detail-page header: where you are, what this is, and how long it takes —
// in reading order, on the same measure as the body text below it.
export const ArticleHeader: FC<Props> = ({
  Link,
  trail,
  title,
  titleStyle,
  description,
  date,
  dateLabel,
  updated,
  minutes,
  tags,
  actions,
}) => (
  <header className='relative px-6 pt-16 pb-10 md:px-10 md:pt-20'>
    <div className='mx-auto max-w-[68ch]'>
      <Breadcrumbs Link={Link} trail={trail} hideCurrent />
      <h1
        style={titleStyle}
        className='mt-6 text-[clamp(1.9rem,7.4vw,2.75rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-balance text-deep-blue-900'
      >
        {title}
      </h1>
      <p className='mt-5 text-lg leading-relaxed text-pretty text-deep-blue-600'>
        {description}
      </p>
      <p className='mt-6 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-deep-blue-600'>
        <time dateTime={date}>{dateLabel}</time>
        {updated ? (
          <span>
            Updated <time dateTime={updated.date}>{updated.label}</time>
          </span>
        ) : null}
        {minutes ? <span>{minutes} min read</span> : null}
        {tags && tags.length > 0 ? <span>{tags.join(', ')}</span> : null}
      </p>
      {actions ? (
        <div className='mt-6 flex flex-wrap gap-2.5'>{actions}</div>
      ) : null}
    </div>
    <div
      aria-hidden='true'
      className='rule-fade absolute inset-x-4 bottom-0 sm:inset-x-6'
    />
  </header>
);
