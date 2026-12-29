import { FOCUS_RING } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import GanigaMark from '~/assets/icons/ganiga-mark';
import GithubIcon from '~/assets/icons/github-mark';
import LinkedinMark from '~/assets/icons/linkedin-mark';
import { CONTACT_EMAIL } from '~/lib/seo';
import { Accent } from '../accent';

export const HeroSection = () => (
  <section className='site-hero relative px-6 pb-12 pt-17 sm:px-10 sm:pb-16 sm:pt-28'>
    <div className='relative'>
      <div className='animate-rise flex items-center gap-4'>
        <Link
          to='/about'
          className={`pressable shrink-0 rounded-full ${FOCUS_RING}`}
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
          <h1 className='text-[22px] font-semibold leading-tight tracking-[-0.02em]'>
            Bernardo Forcillo
          </h1>
          <p className='mt-0.5 text-[15px] text-deep-blue-600'>
            Software engineer · Italy
          </p>
        </div>
      </div>
      <div className='mt-7 max-w-[58ch] space-y-4 text-[18px] leading-[1.62] text-deep-blue-700'>
        <p className='animate-rise [--rise-step:1]'>
          Engineering for the real world. I build across{' '}
          <Accent kind='systems'>distributed systems</Accent>,{' '}
          <Accent kind='infrastructure'>AI infrastructure</Accent>,{' '}
          <Accent kind='tools'>developer tools</Accent>, and{' '}
          <Accent kind='products'>connected products</Accent>. I care about the
          details that make a system useful over time.
        </p>
        <p className='animate-rise [--rise-step:2]'>
          Currently building infrastructure and products at{' '}
          <a
            href='https://ganiga.ai'
            target='_blank'
            rel='noopener noreferrer'
            className={`whitespace-nowrap rounded-sm font-medium hover:text-azure-radiance-700 ${FOCUS_RING}`}
          >
            <GanigaMark className='inline-social-icon' />{' '}
            <span className='underline decoration-deep-blue-300 underline-offset-4'>
              Ganiga Innovation
            </span>
          </a>
          .
        </p>
        <p className='animate-rise [--rise-step:3]'>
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
        className={`animate-rise surface-control pressable mt-7 [--rise-step:4] inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium ${FOCUS_RING}`}
      >
        Explore my work{' '}
        <ArrowUpRight size={14} className='arrow-nudge' aria-hidden='true' />
      </Link>
    </div>
  </section>
);
