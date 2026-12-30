import { FOCUS_RING, Prose } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { Check, Link2 } from 'lucide-react';
import type { Note } from '~/content';
import { formatDay } from '~/lib/group-by-day';
import { SITE_URL } from '~/lib/seo';
import { titleTransition } from '~/lib/title-transition';
import { useCopy } from '~/lib/use-copy';
import { MarginNote } from '~/templates/ui/margin-note';

/** A note is one idea: it is set large, like something said out loud. */
export const NoteText = ({ note }: { note: Note }) => (
  <Prose
    html={note.html}
    className='mt-0 text-[clamp(1.25rem,5.4vw,1.5rem)] leading-[1.5] tracking-[-0.018em] text-deep-blue-900'
  />
);

/** A whole note in the list; its title leads to its own page. */
export const NoteEntry = ({ note }: { note: Note }) => (
  <article className='relative'>
    <MarginNote className='mb-2 lg:mb-0 lg:pt-0.5'>
      <time dateTime={note.date}>{formatDay(note.date)}</time>
    </MarginNote>
    <h2
      style={titleTransition(note.noteSlug)}
      className='mb-4 w-fit text-base font-semibold tracking-tight'
    >
      <Link
        to='/notes/$noteSlug'
        params={{ noteSlug: note.noteSlug }}
        className={`rounded-sm underline-offset-4 hover:underline ${FOCUS_RING}`}
      >
        {note.title}
      </Link>
    </h2>
    <NoteText note={note} />
    <CopyLink note={note} />
  </article>
);

const CopyLink = ({ note }: { note: Note }) => {
  const { copied, copy } = useCopy(`${SITE_URL}/notes/${note.noteSlug}`);
  const Icon = copied ? Check : Link2;
  return (
    <div className='mt-5 flex items-center'>
      <button
        type='button'
        onClick={copy}
        className={`${FOCUS_RING} pressable inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full text-sm text-deep-blue-600 hover:text-deep-blue-900`}
      >
        <Icon
          key={copied ? 'copied' : 'copy'}
          size={15}
          aria-hidden='true'
          className={copied ? 'pop-in text-azure-radiance-700' : undefined}
        />
        Copy link
        <span className='sr-only'> to {note.title}</span>
      </button>
      <output className='ml-2 text-sm text-deep-blue-600'>
        {copied ? 'Copied' : ''}
      </output>
    </div>
  );
};
