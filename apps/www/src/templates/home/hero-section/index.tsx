import { FOCUS_RING } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, Boxes, CircuitBoard, Network } from 'lucide-react';
import GithubIcon from '~/assets/icons/github-mark';
import LinkedinMark from '~/assets/icons/linkedin-mark';
import { CONTACT_EMAIL } from '~/lib/seo';

export const HeroSection = () => (
  <section className='site-hero relative px-6 pb-12 pt-17 sm:px-10 sm:pt-24'>
    <div className='relative animate-rise'>
      <div className='flex items-center gap-4'>
        <Link
          to='/about'
          className={`glass-surface shrink-0 rounded-full p-1 ${FOCUS_RING}`}
          aria-label='About Bernardo Forcillo'
        >
          <img
            src='/bernardo-forcillo.jpg'
            alt=''
            width={460}
            height={460}
            className='size-14 rounded-full object-cover'
          />
        </Link>
        <div>
          <h1 className='text-[clamp(1.5rem,5vw,2rem)] font-semibold leading-tight tracking-[-0.045em]'>
            Bernardo Forcillo
          </h1>
          <p className='mt-1 text-[15px] text-deep-blue-600'>
            Software engineer · Italy
          </p>
        </div>
      </div>
      <div className='mt-7 max-w-[58ch] space-y-4 text-[clamp(1rem,2.2vw,1.15rem)] leading-[1.7] text-deep-blue-700'>
        <p>
          Engineering for the real world. I build across{' '}
          <span className='inline-accent-blue'>
            distributed systems <Network size={16} aria-hidden='true' />
          </span>
          ,{' '}
          <span className='inline-accent-violet'>
            AI infrastructure <Boxes size={16} aria-hidden='true' />
          </span>
          , developer tools, and{' '}
          <span className='inline-accent-teal'>
            connected products <CircuitBoard size={16} aria-hidden='true' />
          </span>
          . I care about the details that make a system useful over time.
        </p>
        <p>
          Currently building infrastructure and products at{' '}
          <a
            href='https://ganiga.ai'
            target='_blank'
            rel='noopener noreferrer'
            className={`rounded-sm font-medium underline decoration-deep-blue-300 underline-offset-4 hover:text-azure-radiance-700 ${FOCUS_RING}`}
          >
            Ganiga Innovation
          </a>
          .
        </p>
        <p>
          Find me on{' '}
          <a
            href='https://github.com/bernardoforcillo'
            target='_blank'
            rel='noopener noreferrer'
            className={`whitespace-nowrap rounded-sm font-medium hover:text-azure-radiance-700 ${FOCUS_RING}`}
          >
            <GithubIcon className='inline-social-icon' aria-hidden='true' />{' '}
            <span className='underline decoration-deep-blue-300 underline-offset-4'>
              GitHub
            </span>
          </a>{' '}
          or{' '}
          <a
            href='https://linkedin.com/in/bernardoforcillo'
            target='_blank'
            rel='noopener noreferrer'
            className={`whitespace-nowrap rounded-sm font-medium hover:text-azure-radiance-700 ${FOCUS_RING}`}
          >
            <LinkedinMark className='inline-social-icon' aria-hidden='true' />{' '}
            <span className='underline decoration-deep-blue-300 underline-offset-4'>
              LinkedIn
            </span>
          </a>
          .{' '}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className={`rounded-sm font-medium underline decoration-deep-blue-300 underline-offset-4 hover:text-azure-radiance-700 ${FOCUS_RING}`}
          >
            Say hello
          </a>
          .
        </p>
      </div>
      <Link
        to='/projects'
        className={`glass-secondary mt-6 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${FOCUS_RING}`}
      >
        Explore my work <ArrowUpRight size={14} aria-hidden='true' />
      </Link>
    </div>
  </section>
);
