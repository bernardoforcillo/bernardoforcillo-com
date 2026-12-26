import {
  ArticleActions,
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
} from '@monorepo/components';
import { Link, useRouterState } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Mail } from 'lucide-react';
import { type FC, type ReactNode, useRef } from 'react';
import { useReadTracking } from '~/features/analytics/use-read-tracking';
import { CONTACT_EMAIL } from '~/lib/seo';

type Props = {
  /** Used as the subject of the reply email. */
  title: string;
  back: { to: '/blog' | '/notes' | '/projects'; label: string };
  /** The hub this page belongs to: "Part of the <name>." */
  guide?: { path: string; name: string };
};

// TanStack's Link types `to` as the route union; this takes a fixed list.
const BackLink = Link as unknown as FC<{
  to: string;
  className?: string;
  children: ReactNode;
}>;

// Closes a detail page with the two things a finished reader can do next:
// answer it, or go back to the list it came from. Reaching it is also the
// "end of the article" signal for read tracking.
export const ArticleFooter: FC<Props> = ({ title, back, guide }) => {
  const ref = useRef<HTMLElement>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useReadTracking(ref, pathname);

  return (
    <>
      {guide ? (
        <nav aria-label='Guide' className='px-6 pb-8 md:px-0'>
          <p className='mx-auto max-w-[68ch] text-[15px] leading-7 text-deep-blue-600'>
            Part of the{' '}
            <BackLink
              to={guide.path}
              className='font-medium text-azure-radiance-700 underline decoration-azure-radiance-300 underline-offset-4 hover:decoration-azure-radiance-700'
            >
              {guide.name}
            </BackLink>
            <ArrowRight
              size={14}
              aria-hidden='true'
              className='ml-1 inline align-[-2px] text-azure-radiance-700'
            />
          </p>
        </nav>
      ) : null}
      <ArticleActions
        containerRef={ref}
        back={
          <BackLink to={back.to} className={BUTTON_SECONDARY}>
            <ArrowLeft size={14} aria-hidden='true' /> {back.label}
          </BackLink>
        }
        reply={
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Re: ${title}`)}`}
            className={BUTTON_PRIMARY}
          >
            <Mail size={14} aria-hidden='true' /> Reply by email
          </a>
        }
      />
    </>
  );
};
