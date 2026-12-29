import type { FC, ReactNode } from 'react';
import { FOCUS_RING } from '../../primitives/focus';
import type { LinkComponent, NavItem } from '../../primitives/link';

/** A control rather than a page, e.g. reopening the cookie preferences. */
type FooterAction = { label: string; onClick: () => void };

type Props = {
  Link: LinkComponent;
  /** Pre-formatted rights line, so the app keeps ownership of i18n. */
  rights: string;
  legal: NavItem[];
  /** Rendered as buttons after the legal links. */
  legalActions?: FooterAction[];
  elsewhere: { label: string; href: string }[];
  /** Right side of the first line, e.g. a place and its local time. */
  aside?: ReactNode;
};

const LINK_CLASS = `inline-flex min-h-6 items-center rounded-sm transition-colors hover:text-deep-blue-900 ${FOCUS_RING}`;

// mailto: opens the mail client in place; everything else is another site.
const externalProps = (href: string) =>
  href.startsWith('mailto:')
    ? {}
    : { target: '_blank', rel: 'noopener noreferrer' };

export const Footer: FC<Props> = ({
  Link,
  rights,
  legal,
  legalActions = [],
  elsewhere,
  aside,
}) => (
  <footer className='mx-6 mt-16 grid gap-4 border-t border-deep-blue-200 pb-10 pt-7 text-[13px] text-deep-blue-600 sm:mx-10'>
    <div className='flex flex-wrap items-center justify-between gap-x-6 gap-y-3'>
      <ul aria-label='Elsewhere' className='flex flex-wrap gap-x-4 gap-y-1'>
        {elsewhere.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              {...externalProps(link.href)}
              className={LINK_CLASS}
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
      {aside}
    </div>
    <div className='flex flex-wrap items-center justify-between gap-x-6 gap-y-3'>
      <ul aria-label='Legal' className='flex flex-wrap gap-x-4 gap-y-1'>
        {legal.map((link) => (
          <li key={link.to}>
            <Link to={link.to} className={LINK_CLASS}>
              {link.label}
            </Link>
          </li>
        ))}
        {legalActions.map((action) => (
          <li key={action.label}>
            <button
              type='button'
              onClick={action.onClick}
              className={LINK_CLASS}
            >
              {action.label}
            </button>
          </li>
        ))}
      </ul>
      <p>{rights}</p>
    </div>
  </footer>
);
