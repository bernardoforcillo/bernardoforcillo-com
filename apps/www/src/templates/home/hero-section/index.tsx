import {
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  FOCUS_RING,
} from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { CONTACT_EMAIL } from '~/lib/seo';

export const HeroSection = () => (
  <section className='site-hero relative overflow-hidden px-6 pb-12 pt-16 sm:px-10 sm:pt-24 lg:pb-20'>
    <div className='relative grid items-center gap-12 lg:grid-cols-[1.65fr_1fr] lg:gap-16'>
      <div className='animate-rise min-w-0'>
        <p className='mb-6 flex items-center gap-2 text-sm font-medium text-deep-blue-600'>
          <span
            className='size-2 rounded-full bg-azure-radiance-600'
            aria-hidden='true'
          />
          Bernardo Forcillo · Software engineer
        </p>
        <h1 className='max-w-[12ch] text-[clamp(3.2rem,7.8vw,6.6rem)] font-semibold leading-[0.94] tracking-[-0.055em] text-deep-blue-900'>
          Engineering for the{' '}
          <span className='text-azure-radiance-700'>real world.</span>
        </h1>
        <p className='mt-7 max-w-[46ch] text-lg leading-relaxed text-deep-blue-600 sm:text-xl'>
          I build software and infrastructure across distributed systems,
          developer tools, AI, and connected products. From research to the
          details that make a product work.
        </p>
        <div className='mt-8 flex flex-wrap gap-3'>
          <Link to='/projects' className={BUTTON_PRIMARY}>
            Explore my work <ArrowDownRight size={17} aria-hidden='true' />
          </Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className={BUTTON_SECONDARY}>
            Get in touch <ArrowUpRight size={15} aria-hidden='true' />
          </a>
        </div>
      </div>
      <div className='relative grid max-w-[460px] gap-3 lg:max-w-none'>
        <Link
          to='/about'
          className={`group relative block overflow-hidden rounded-[24px] border border-deep-blue-200 bg-deep-blue-100 ${FOCUS_RING}`}
        >
          <img
            src='/bernardo-forcillo.jpg'
            alt='Bernardo Forcillo outdoors'
            width={460}
            height={460}
            fetchPriority='high'
            className='aspect-[6/5] w-full object-cover object-[50%_42%] transition-transform duration-500 motion-safe:group-hover:scale-[1.035]'
          />
          <span className='absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-deep-blue-900 shadow-sm'>
            About me <ArrowUpRight size={14} aria-hidden='true' />
          </span>
        </Link>
        <div className='flex items-center justify-between gap-4 rounded-2xl border border-deep-blue-200 bg-white px-4 py-4'>
          <div>
            <p className='text-xs font-medium text-deep-blue-600'>
              Currently building at
            </p>
            <a
              href='https://ganiga.ai'
              target='_blank'
              rel='noopener noreferrer'
              className={`mt-1 inline-flex items-center gap-1.5 rounded-sm font-semibold text-deep-blue-900 hover:text-azure-radiance-700 ${FOCUS_RING}`}
            >
              Ganiga Innovation <ArrowUpRight size={14} aria-hidden='true' />
            </a>
          </div>
          <span className='shrink-0 rounded-full bg-deep-blue-50 px-3 py-1.5 text-xs text-deep-blue-600'>
            Italy
          </span>
        </div>
      </div>
    </div>
  </section>
);
