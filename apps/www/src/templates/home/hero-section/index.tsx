import { InlineAccent, Introduction } from '@monorepo/components';
import {
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  FOCUS_RING,
} from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Boxes, Sparkles } from 'lucide-react';
import { CONTACT_EMAIL } from '~/lib/seo';
import { STACK } from '../data';

export const HeroSection = () => (
  <Introduction
    title='I build systems that work in the real world.'
    subtitle='Software engineer · Bernardo Forcillo'
    introduction={
      <>
        I turn ideas into working systems, from{' '}
        <InlineAccent
          icon={
            <Boxes
              aria-hidden='true'
              className='ml-1 inline-block size-[0.8em] align-baseline'
            />
          }
        >
          infrastructure
        </InlineAccent>{' '}
        to the products people use. I’m interested in the hard problems, the
        small details, and everything it takes to bring an idea into{' '}
        <InlineAccent
          icon={
            <Sparkles
              aria-hidden='true'
              className='ml-1 inline-block size-[0.8em] align-baseline'
            />
          }
        >
          reality
        </InlineAccent>
        .
      </>
    }
    current={
      <>
        Currently building infrastructure and products at{' '}
        <a
          href='https://ganiga.ai'
          target='_blank'
          rel='noopener noreferrer'
          className={`rounded-sm text-azure-radiance-700 underline decoration-azure-radiance-300 underline-offset-3 hover:decoration-azure-radiance-700 ${FOCUS_RING}`}
        >
          Ganiga Innovation
        </a>
        .
      </>
    }
    actions={
      <>
        <a href={`mailto:${CONTACT_EMAIL}`} className={BUTTON_PRIMARY}>
          Get in touch <ArrowRight size={14} aria-hidden='true' />
        </a>
        <Link to='/projects' className={BUTTON_SECONDARY}>
          Selected work <ArrowRight size={14} aria-hidden='true' />
        </Link>
      </>
    }
    metadata={
      <>
        <span className='text-deep-blue-900'>Stack</span>{' '}
        {STACK.join(' / ').toLowerCase()}
      </>
    }
  />
);
