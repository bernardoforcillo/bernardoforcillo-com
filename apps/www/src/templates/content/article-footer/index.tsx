import {
  ArticleActions,
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
} from '@monorepo/components';
import { Link, useRouterState } from '@tanstack/react-router';
import { ArrowLeft, Mail } from 'lucide-react';
import { type FC, type ReactNode, useRef } from 'react';
import { useReadTracking } from '~/features/analytics/use-read-tracking';
import { CONTACT_EMAIL } from '~/lib/seo';

type Props = {
  /** Used as the subject of the reply email. */
  title: string;
  back: { to: '/blog' | '/notes' | '/projects'; label: string };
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
export const ArticleFooter: FC<Props> = ({ title, back }) => {
  const ref = useRef<HTMLElement>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useReadTracking(ref, pathname);

  return (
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
  );
};
