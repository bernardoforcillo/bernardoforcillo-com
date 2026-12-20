import { FOCUS_RING } from '@monorepo/components';
import { Link, createFileRoute } from '@tanstack/react-router';
import {
  ArrowUpRight,
  CircuitBoard,
  FlaskConical,
  Network,
  Rocket,
} from 'lucide-react';
import GithubIcon from '~/assets/icons/github-mark';
import LinkedinMark from '~/assets/icons/linkedin-mark';
import XMark from '~/assets/icons/x-mark';
import { buildProfilePageJsonLd, pageHead } from '~/lib/seo';
import { LocationJourney } from '~/templates/about-location-journey';
import { ClosingCtaSection } from '~/templates/home/closing-cta-section';

// Kept as-is: the document description is part of the SEO parity baseline.
const DESCRIPTION = 'About Bernardo';

const PROFILES = [
  {
    label: 'GitHub',
    handle: 'bernardoforcillo',
    href: 'https://github.com/bernardoforcillo',
    icon: <GithubIcon aria-hidden='true' className='h-4 w-4' />,
  },
  {
    label: 'LinkedIn',
    handle: 'in/bernardoforcillo',
    href: 'https://linkedin.com/in/bernardoforcillo',
    icon: <LinkedinMark aria-hidden='true' className='h-4 w-4' />,
  },
  {
    label: 'X',
    handle: '@bernforcillo',
    href: 'https://x.com/bernforcillo',
    icon: <XMark aria-hidden='true' className='h-3.5 w-3.5' />,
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
      <article className='animate-rise px-6 pb-8 pt-16 sm:px-10 sm:pt-20'>
        <div className='grid items-center gap-7 sm:grid-cols-[1.35fr_1fr] sm:gap-10'>
          <div>
            <p className='mb-5 text-sm font-medium text-azure-radiance-700'>
              About me
            </p>
            <h1 className='max-w-[13ch] text-[clamp(2rem,6vw,3.15rem)] font-semibold leading-tight tracking-[-0.045em]'>
              Hi, I’m Bernardo.
            </h1>
            <p className='mt-4 max-w-[42ch] text-lg leading-relaxed text-deep-blue-600'>
              I’m a software engineer from southern Italy, interested in what
              happens between an idea and the moment it works in the real world.
            </p>
            <div className='mt-6 flex flex-wrap gap-2'>
              {PROFILES.map((profile) => (
                <a
                  key={profile.href}
                  href={profile.href}
                  target='_blank'
                  rel='noopener noreferrer'
                  className={`${FOCUS_RING} inline-flex items-center gap-2 glass-secondary rounded-full px-4 py-2 text-sm font-medium hover:bg-deep-blue-50`}
                >
                  {profile.icon}
                  {profile.label}
                  <ArrowUpRight size={13} aria-hidden='true' />
                </a>
              ))}
            </div>
          </div>
          <figure className='min-w-0 max-w-[330px] glass-surface rounded-[32px] p-2.5 lg:max-w-none'>
            <img
              src='/bernardo-forcillo.jpg'
              alt='Bernardo Forcillo outdoors'
              width={460}
              height={460}
              className='aspect-[6/5] w-full rounded-[24px] object-cover object-[50%_42%]'
            />
            <figcaption className='flex justify-between gap-4 px-2 py-3 text-xs text-deep-blue-600'>
              <span>Bernardo Forcillo</span>
              <span>Italy</span>
            </figcaption>
          </figure>
        </div>
        <p className='mt-14 text-base leading-relaxed text-deep-blue-700 sm:text-lg'>
          My journey in Italy took me from <LocationJourney />.
        </p>
        <div className='my-10 grid gap-6 border-y border-deep-blue-200 py-8 sm:grid-cols-3 sm:gap-6'>
          <div>
            <p className='text-sm text-deep-blue-600'>Currently</p>
            <p className='mt-2 text-sm font-semibold'>Ganiga Innovation</p>
          </div>
          <div>
            <p className='text-sm text-deep-blue-600'>Focus</p>
            <p className='mt-2 text-lg font-semibold'>
              Infrastructure and products
            </p>
          </div>
          <div>
            <p className='text-sm text-deep-blue-600'>Interests</p>
            <p className='mt-2 text-lg font-semibold'>
              Science, technology and design
            </p>
          </div>
        </div>
        <div className='mx-auto max-w-[760px]'>
          <h2 className='text-xl font-semibold tracking-tight'>
            How I think about engineering.
          </h2>
          <div className='mt-6 space-y-6 text-base leading-[1.8] text-deep-blue-700'>
            <p>
              My work brings together{' '}
              <span className='inline-accent-violet'>
                research <FlaskConical size={16} aria-hidden='true' />
              </span>
              , product thinking, and engineering. That can mean exploring an
              open question, building{' '}
              <span className='inline-accent-blue'>
                distributed infrastructure{' '}
                <Network size={16} aria-hidden='true' />
              </span>
              , or thinking about the{' '}
              <span className='inline-accent-teal'>
                interface <CircuitBoard size={16} aria-hidden='true' />
              </span>{' '}
              someone will actually use.
            </p>
            <h2 className='text-lg font-semibold tracking-tight text-deep-blue-900'>
              Engineering at Ganiga
            </h2>
            <p>
              These days I’m at{' '}
              <a
                href='https://ganiga.ai'
                target='_blank'
                rel='noopener noreferrer'
                className={`rounded-sm text-azure-radiance-700 underline decoration-azure-radiance-300 underline-offset-4 hover:decoration-azure-radiance-700 ${FOCUS_RING}`}
              >
                Ganiga Innovation
              </a>
              , building infrastructure and products. I’m especially drawn to
              ambitious technical problems and the details that make a system
              useful beyond the prototype.
            </p>
            <p>
              “Be relentless. Act different.{' '}
              <span className='inline-accent-blue'>
                Ship fast <Rocket size={16} aria-hidden='true' />
              </span>
              .” It’s a reminder to stay curious, think independently, and keep
              moving from ideas to things that work.
            </p>
            <p>
              You can explore my{' '}
              <Link
                to='/projects'
                className={`rounded-sm text-azure-radiance-700 underline decoration-azure-radiance-300 underline-offset-4 hover:decoration-azure-radiance-700 ${FOCUS_RING}`}
              >
                projects
              </Link>{' '}
              or read what I’m thinking about on the{' '}
              <Link
                to='/blog'
                className={`rounded-sm text-azure-radiance-700 underline decoration-azure-radiance-300 underline-offset-4 hover:decoration-azure-radiance-700 ${FOCUS_RING}`}
              >
                blog
              </Link>
              .
            </p>
          </div>
        </div>
      </article>
      <ClosingCtaSection />
    </>
  );
}
