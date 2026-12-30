import { FOCUS_RING } from '@monorepo/components';
import { createFileRoute } from '@tanstack/react-router';
import { GraduationCap } from 'lucide-react';
import GithubIcon from '~/assets/icons/github-mark';
import LinkedinMark from '~/assets/icons/linkedin-mark';
import XMark from '~/assets/icons/x-mark';
import { buildProfilePageJsonLd, pageHead } from '~/lib/seo';
import { TelescopicBio } from '~/templates/about/telescopic-bio';
import { ClosingCtaSection } from '~/templates/home/closing-cta-section';
import { ExperienceList } from '~/templates/home/experience-section';
import { ROW_CLASS } from '~/templates/home/row-list';

// Kept as-is: the document description is part of the SEO parity baseline.
const DESCRIPTION = 'About Bernardo';

const PROFILES = [
  {
    label: 'GitHub',
    href: 'https://github.com/bernardoforcillo',
    icon: <GithubIcon aria-hidden='true' className='size-4.5' />,
  },
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com/in/bernardoforcillo',
    icon: <LinkedinMark aria-hidden='true' className='size-4.5' />,
  },
  {
    label: 'X',
    href: 'https://x.com/bernforcillo',
    icon: <XMark aria-hidden='true' className='size-4' />,
  },
];

export const Route = createFileRoute('/_default/about')({
  head: () =>
    pageHead({
      title: 'About',
      description: DESCRIPTION,
      path: '/about',
      jsonLd: [buildProfilePageJsonLd('/about')],
    }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <>
      <article className='px-6 pt-14 sm:px-10 sm:pt-20'>
        <header className='mb-8 flex items-end justify-between gap-6'>
          <img
            src='/bernardo-forcillo.jpg'
            alt='Bernardo Forcillo outdoors'
            width={460}
            height={460}
            className='about-portrait size-28 rounded-[28px] object-cover sm:size-32'
          />
          <ul className='-mr-2.5 flex' aria-label='My profiles'>
            {PROFILES.map((profile) => (
              <li key={profile.href}>
                <a
                  href={profile.href}
                  target='_blank'
                  rel='noopener noreferrer'
                  aria-label={profile.label}
                  className={`pressable inline-flex size-10 items-center justify-center rounded-full text-deep-blue-600 hover:bg-deep-blue-100 hover:text-deep-blue-900 ${FOCUS_RING}`}
                >
                  {profile.icon}
                </a>
              </li>
            ))}
          </ul>
        </header>

        <TelescopicBio />

        <div className='py-24 sm:py-32'>
          <p className='text-base text-deep-blue-700'>My personal motto is</p>
          <p className='motto mt-3'>
            <strong>Be relentless.</strong> <strong>Act different.</strong>{' '}
            <strong>Ship fast.</strong>
          </p>
        </div>

        <section aria-labelledby='background'>
          <h2
            id='background'
            className='mb-4 text-base font-semibold tracking-tight'
          >
            Experience and education
          </h2>
          <ExperienceList />
          <div className={`${ROW_CLASS} -mx-3`}>
            <span className='flex size-11 items-center justify-center rounded-xl border border-deep-blue-200 bg-white text-deep-blue-700'>
              <GraduationCap size={20} strokeWidth={1.7} aria-hidden='true' />
            </span>
            <div className='min-w-0'>
              <h3 className='text-base font-medium tracking-tight'>
                Computer engineering
              </h3>
              <p className='text-[15px] leading-normal text-deep-blue-600'>
                University of Basilicata
              </p>
            </div>
            <p className='text-[13px] text-deep-blue-600'>Dropped out 2025</p>
          </div>
        </section>
      </article>
      <ClosingCtaSection />
    </>
  );
}
