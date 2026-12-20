import { FOCUS_RING } from '@monorepo/components';
import { Link, createFileRoute } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import GithubIcon from '~/assets/icons/github-mark';
import LinkedinMark from '~/assets/icons/linkedin-mark';
import XMark from '~/assets/icons/x-mark';
import { buildProfilePageJsonLd, pageHead } from '~/lib/seo';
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
      <article className='animate-rise mx-auto max-w-[760px] px-6 pb-8 pt-16 sm:px-10 sm:pt-24'>
        <div className='flex items-center gap-4'>
          <img
            src='/bernardo-forcillo.jpg'
            alt='Bernardo Forcillo'
            width={460}
            height={460}
            className='size-20 rounded-2xl object-cover sm:size-24'
          />
          <p className='text-sm font-medium text-azure-radiance-700'>About</p>
        </div>
        <h1 className='mt-4 text-[clamp(2.75rem,7vw,4.5rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-deep-blue-900'>
          A little more about me.
        </h1>
        <p className='mt-6 max-w-[32ch] text-[clamp(1.25rem,3vw,1.75rem)] leading-[1.5] tracking-[-0.025em] text-deep-blue-800'>
          I’m Bernardo, a software engineer interested in what happens between
          an idea and the moment it works in the real world.
        </p>

        <div className='mt-12 space-y-6 text-base leading-[1.8] text-deep-blue-700 sm:text-lg'>
          <p>
            My work brings together research, product thinking, and engineering.
            That can mean exploring an open question, building distributed
            infrastructure, or thinking about the interface someone will
            actually use.
          </p>
          <h2 className='text-2xl font-semibold tracking-tight text-deep-blue-900'>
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
            “Be relentless. Act different. Ship fast.” It’s a reminder to stay
            curious, think independently, and keep moving from ideas to things
            that work.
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

        <section
          aria-labelledby='elsewhere'
          className='mt-14 border-t border-deep-blue-200 pt-8'
        >
          <h2
            id='elsewhere'
            className='text-sm font-semibold text-deep-blue-900'
          >
            Find me elsewhere
          </h2>
          <ul className='mt-4 grid gap-2 sm:grid-cols-2'>
            {PROFILES.map((profile) => (
              <li key={profile.href}>
                <a
                  href={profile.href}
                  target='_blank'
                  rel='noopener noreferrer'
                  className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-deep-blue-700 transition-colors hover:bg-white hover:text-deep-blue-900 ${FOCUS_RING}`}
                >
                  {profile.icon}
                  <span>
                    <span className='font-semibold text-deep-blue-900'>
                      {profile.label}
                    </span>
                    <span className='ml-2'>{profile.handle}</span>
                  </span>
                  <ArrowUpRight
                    size={15}
                    aria-hidden='true'
                    className='ml-auto shrink-0 transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5 motion-reduce:transition-none'
                  />
                </a>
              </li>
            ))}
          </ul>
        </section>
      </article>
      <ClosingCtaSection />
    </>
  );
}
