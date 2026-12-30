import { FOCUS_RING } from '@monorepo/components';
import { type ReactNode, useState } from 'react';
import GanigaMark from '~/assets/icons/ganiga-mark';

const DETAILS = [
  'bernalda',
  'pisa',
  'products',
  'ambition',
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
            I’m a software engineer from{' '}
            {more(
              'bernalda',
              'Bernalda',
              ', a small town in southern Italy where I grew up fascinated by what was happening in Silicon Valley',
            )}
            , now based in{' '}
            {more(
              'pisa',
              'Pisa',
              '. Moving was a natural next step: I’m competitive by nature, and I like working alongside people who challenge the way I think',
            )}
            .
          </p>
        </div>
        <p>
          I build{' '}
          {more(
            'products',
            'infrastructure and products',
            ', from an open question to the interface someone will actually use,',
          )}{' '}
          at{' '}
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
          .
        </p>
        <p>
          My ambition is to build companies that take on{' '}
          {more(
            'ambition',
            'problems worth solving',
            ', like the people I looked up to as a child, who started with an idea and changed entire industries',
          )}
          .
        </p>
        <p>
          I think in{' '}
          {more(
            'decades',
            'decades',
            ', a habit I take from Charlie Munger and Warren Buffett along with mental models and independent judgment',
          )}
          , and I ship{' '}
          {more(
            'fast',
            'fast',
            ', with the relentlessness I admire in Elon Musk for taking on unusually difficult problems and seeing them through',
          )}
          .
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
