import { FOCUS_RING } from '@monorepo/components';
import { type ReactNode, useState } from 'react';
import GanigaMark from '~/assets/icons/ganiga-mark';

const DETAILS = [
  'platforms',
  'bernalda',
  'pisa',
  'stories',
  'university',
  'products',
  'tools',
  'decades',
  'fast',
] as const;
type Detail = (typeof DETAILS)[number];

/** A short introduction that grows where the reader asks for more. */
export const TelescopicBio = () => {
  const [open, setOpen] = useState<ReadonlySet<Detail>>(new Set());
  const all = open.size === DETAILS.length;

  const toggle = (detail: Detail) =>
    setOpen((current) => {
      const next = new Set(current);
      if (!next.delete(detail)) next.add(detail);
      return next;
    });

  // A function, not a component: the button must keep its focus on re-render.
  const more = (detail: Detail, words: string, text: ReactNode) => (
    <>
      <button
        type='button'
        aria-expanded={open.has(detail)}
        onClick={() => toggle(detail)}
        className={`bio-more ${FOCUS_RING}`}
      >
        {words}
        <svg viewBox='0 0 12 12' aria-hidden='true' className='bio-more-mark'>
          <path d='M2 6h8' />
          <path d='M6 2v8' className='bio-more-bar' />
        </svg>
      </button>
      {/* Always in the document, so search engines read the whole story. */}
      <span hidden={!open.has(detail)} className='bio-detail'>
        {text}
      </span>
    </>
  );

  return (
    <div>
      <div className='bio'>
        <div>
          <h1 className='inline'>Hi, I’m Bernardo.</h1>{' '}
          <p className='inline'>
            I build platforms and ecosystems, and the{' '}
            {more(
              'platforms',
              'shared blocks',
              ', solved once and reused by every product,',
            )}{' '}
            that make them faster to build.
          </p>
        </div>
        <p>
          I’m from{' '}
          {more(
            'bernalda',
            'Bernalda',
            ', a small town in southern Italy, a long way from the Silicon Valley I was obsessed with',
          )}
          , and I moved to{' '}
          {more(
            'pisa',
            'Pisa',
            ' to start somewhere new, around people who challenge me',
          )}
          .
        </p>
        <p>
          As a child I loved the stories of people who{' '}
          {more(
            'stories',
            'started with an idea',
            ', built a company around it and changed how a whole industry worked',
          )}
          . I still want to be one of them.
        </p>
        <p>
          In 2025 I{' '}
          {more(
            'university',
            'left university',
            ', where computer engineering had taught me how to take a hard problem apart,',
          )}{' '}
          and joined{' '}
          <a
            href='https://ganiga.ai/'
            target='_blank'
            rel='noopener noreferrer'
            className={`group whitespace-nowrap rounded-sm text-deep-blue-900 ${FOCUS_RING}`}
          >
            <GanigaMark className='inline-social-icon' />{' '}
            <span className='underline decoration-deep-blue-300 decoration-2 underline-offset-[0.2em] group-hover:decoration-current'>
              Ganiga Innovation
            </span>
          </a>
          . I build{' '}
          {more(
            'products',
            'connected products',
            ' there, from the board to the interface, with AI running on the device itself',
          )}
          .
        </p>
        <p>
          On my own I make{' '}
          {more(
            'tools',
            'open-source tools',
            ': Ward, which finds known vulnerabilities in the software you depend on, and Amaro, a web framework for Go',
          )}
          .
        </p>
        <p>
          I’m learning to{' '}
          {more(
            'decades',
            'think in decades',
            ', like Charlie Munger and Warren Buffett. That takes a patience I’m still working on',
          )}
          .{' '}
          {more(
            'fast',
            'Shipping fast',
            ', with the relentlessness I admire in Elon Musk,',
          )}{' '}
          comes easier.
        </p>
      </div>
      <button
        type='button'
        onClick={() => setOpen(new Set(all ? [] : DETAILS))}
        className={`surface-control pressable mt-8 inline-flex min-h-10 cursor-pointer items-center rounded-full px-4 text-sm font-medium ${FOCUS_RING}`}
      >
        {all ? 'Keep it short' : 'Tell me everything'}
      </button>
    </div>
  );
};
