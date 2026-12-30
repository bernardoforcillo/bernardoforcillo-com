import { FOCUS_RING } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { ProfileLinks } from '~/templates/ui/profile-links';
import { Accent } from '../accent';
import { ExperienceList } from '../experience-section';

export const HeroSection = () => (
  <section className='px-6 pb-10 pt-14 sm:px-10 sm:pb-12 sm:pt-20'>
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
        <h1 className='text-lg font-semibold leading-tight tracking-[-0.02em]'>
          Bernardo Forcillo
        </h1>
        <p className='mt-0.5 text-[15px] text-deep-blue-600'>
          Software engineer in Pisa, Italy
        </p>
      </div>
    </div>
    <div className='statement mt-9 sm:mt-10'>
      <p className='animate-rise [--rise-step:1]'>
        Engineering for the real world. I build across{' '}
        <Accent kind='systems'>distributed systems</Accent>,{' '}
        <Accent kind='infrastructure'>AI infrastructure</Accent>,{' '}
        <Accent kind='tools'>developer tools</Accent>, and{' '}
        <Accent kind='products'>connected products</Accent>.
      </p>
      <p className='animate-rise text-deep-blue-600 [--rise-step:2]'>
        I care about the details that make a system useful over time.
      </p>
    </div>
    <div className='animate-rise mt-9 flex items-center justify-between gap-4 [--rise-step:3]'>
      <Link
        to='/projects'
        className={`surface-control pressable inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-[15px] font-medium ${FOCUS_RING}`}
      >
        Explore my work{' '}
        <ArrowUpRight size={15} className='arrow-nudge' aria-hidden='true' />
      </Link>
      <ProfileLinks />
    </div>
    <div className='animate-rise mt-14 [--rise-step:4]'>
      <h2 className='sr-only'>Experience</h2>
      <ExperienceList />
    </div>
  </section>
);
