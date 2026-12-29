import { FOCUS_RING } from '@monorepo/components';
import { Link, createFileRoute } from '@tanstack/react-router';
import {
  ArrowUpRight,
  BookOpen,
  CircuitBoard,
  FlaskConical,
  FolderCode,
  GraduationCap,
  MapPin,
  Network,
} from 'lucide-react';
import GanigaMark from '~/assets/icons/ganiga-mark';
import GithubIcon from '~/assets/icons/github-mark';
import LinkedinMark from '~/assets/icons/linkedin-mark';
import XMark from '~/assets/icons/x-mark';
import { CONTACT_EMAIL, buildProfilePageJsonLd, pageHead } from '~/lib/seo';
import { ExperienceList } from '~/templates/home/experience-section';
import { ROW_CLASS, RowList } from '~/templates/home/row-list';

const HEADING_CLASS = 'mb-4 text-base font-semibold tracking-tight';
const LEAD_CLASS =
  'text-[clamp(1.25rem,3.4vw,1.5rem)] font-medium leading-[1.4] tracking-[-0.015em] text-deep-blue-900 text-pretty';
const BODY_CLASS = 'mt-4 text-base leading-[1.75] text-deep-blue-700';
const TILE_CLASS =
  'flex size-11 items-center justify-center rounded-xl border border-deep-blue-200 bg-white text-deep-blue-700';

// Kept as-is: the document description is part of the SEO parity baseline.
const DESCRIPTION = 'About Bernardo';

const PROFILES = [
  {
    label: 'GitHub',
    href: 'https://github.com/bernardoforcillo',
    icon: <GithubIcon aria-hidden='true' className='size-4' />,
  },
  {
    label: 'LinkedIn',
    href: 'https://linkedin.com/in/bernardoforcillo',
    icon: <LinkedinMark aria-hidden='true' className='size-4' />,
  },
  {
    label: 'X',
    href: 'https://x.com/bernforcillo',
    icon: <XMark aria-hidden='true' className='size-3.5' />,
  },
];

const DISCOVER = [
  {
    to: '/projects' as const,
    title: 'What I build',
    description: 'Open-source projects and engineering decisions.',
    icon: FolderCode,
  },
  {
    to: '/blog' as const,
    title: 'What I write',
    description: 'Technical articles, ideas, and research notes.',
    icon: BookOpen,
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
    <article className='animate-rise px-6 pb-14 pt-14 sm:px-10 sm:pt-20'>
      <header className='about-intro grid items-center gap-8 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] sm:gap-10'>
        <div>
          <h1 className='text-[clamp(1.75rem,5vw,2.25rem)] font-semibold leading-tight tracking-[-0.05em]'>
            Hi, I’m Bernardo.
          </h1>
          <p className='mt-5 max-w-[42ch] text-[17px] leading-[1.7] text-deep-blue-600'>
            I’m a software engineer from Bernalda, now based in Pisa. I’m driven
            by curiosity, competition, and the challenge of turning ambitious
            ideas into real products.
          </p>
          <ul
            className='mt-7 flex flex-wrap items-center gap-2'
            aria-label='My profiles'
          >
            {PROFILES.map((profile) => (
              <li key={profile.href}>
                <a
                  href={profile.href}
                  target='_blank'
                  rel='noopener noreferrer'
                  className={`about-social surface-control pressable group inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium ${FOCUS_RING}`}
                  aria-label={profile.label}
                >
                  {profile.icon}
                  <span>{profile.label}</span>
                  <ArrowUpRight
                    size={12}
                    className='arrow-nudge text-deep-blue-500'
                    aria-hidden='true'
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
        <figure className='about-portrait surface-card mx-auto w-full max-w-[290px] rounded-[30px] p-2.5 sm:mx-0'>
          <img
            src='/bernardo-forcillo.jpg'
            alt='Bernardo Forcillo outdoors'
            width={460}
            height={460}
            className='aspect-square w-full rounded-[22px] object-cover'
          />
          <figcaption className='flex items-center justify-between gap-2 px-2 py-3 text-xs text-deep-blue-600'>
            <span className='inline-flex items-center gap-1.5'>
              <MapPin
                size={14}
                className='text-azure-radiance-700'
                aria-hidden='true'
              />{' '}
              Pisa, Italy
            </span>
          </figcaption>
        </figure>
      </header>

      <div className='about-story mt-14 max-w-[640px] space-y-16 sm:mt-16'>
        <section aria-labelledby='background'>
          <h2 id='background' className={HEADING_CLASS}>
            Experience and education
          </h2>
          <ExperienceList />
          <div className={`${ROW_CLASS} -mx-3`}>
            <span className={TILE_CLASS}>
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
          </div>
        </section>

        <section aria-labelledby='my-story'>
          <h2 id='my-story' className={HEADING_CLASS}>
            My story
          </h2>
          <p className={LEAD_CLASS}>
            I grew up in Bernalda, a small town in southern Italy, fascinated by
            what was happening in Silicon Valley.
          </p>
          <p className={BODY_CLASS}>
            People there started with an idea, built a company around it, and
            changed entire industries. That is my ambition too: to build
            companies that take on problems worth solving.
          </p>
          <p className={BODY_CLASS}>
            Moving from Bernalda to Pisa was a natural next step. I’m
            competitive by nature, and I like working alongside people who
            challenge the way I think.
          </p>
        </section>

        <section aria-labelledby='my-work'>
          <h2 id='my-work' className={HEADING_CLASS}>
            What I do now
          </h2>
          <p className={LEAD_CLASS}>
            I build infrastructure and products at{' '}
            <a
              href='https://ganiga.ai/'
              target='_blank'
              rel='noopener noreferrer'
              className={`group whitespace-nowrap rounded-sm ${FOCUS_RING}`}
            >
              <GanigaMark className='inline-social-icon' />{' '}
              <span className='underline decoration-deep-blue-300 underline-offset-4 group-hover:decoration-current'>
                Ganiga Innovation
              </span>
            </a>
            .
          </p>
          <p className={BODY_CLASS}>
            My work brings together{' '}
            <span className='inline-accent-violet'>
              research <FlaskConical size={16} aria-hidden='true' />
            </span>
            , product thinking, and engineering. That can mean exploring an open
            question, building{' '}
            <span className='inline-accent-blue'>
              distributed infrastructure{' '}
              <Network size={16} aria-hidden='true' />
            </span>
            , or thinking about the{' '}
            <span className='inline-accent-teal'>
              interface <CircuitBoard size={16} aria-hidden='true' />
            </span>{' '}
            someone will actually use. I’m drawn to the details that make a
            system useful beyond the prototype.
          </p>
        </section>

        <section aria-labelledby='my-approach'>
          <h2 id='my-approach' className={HEADING_CLASS}>
            How I think
          </h2>
          <p className={LEAD_CLASS}>
            From Charlie Munger and Warren Buffett I take mental models,
            independent judgment, and thinking in decades.
          </p>
          <p className={BODY_CLASS}>
            From Elon Musk, the relentlessness to take on unusually difficult
            problems and see them through.
          </p>
          <div className='py-14 sm:py-20'>
            <p className='text-base text-deep-blue-700'>My personal motto is</p>
            <p className='motto mt-3'>
              <strong>Be relentless.</strong> <strong>Act different.</strong>{' '}
              <strong>Ship fast.</strong>
            </p>
            <p className='mt-6 max-w-[52ch] text-base leading-[1.75] text-deep-blue-700'>
              It reminds me to stay curious, think independently, and keep
              moving from ideas to things that work.
            </p>
          </div>
        </section>

        <section aria-labelledby='discover-more'>
          <h2 id='discover-more' className={HEADING_CLASS}>
            Explore further
          </h2>
          <RowList
            rows={DISCOVER.map(({ to, title, description, icon: Icon }) => ({
              key: to,
              content: (
                <Link to={to} className={`${ROW_CLASS} ${FOCUS_RING}`}>
                  <span className={TILE_CLASS}>
                    <Icon size={20} strokeWidth={1.7} aria-hidden='true' />
                  </span>
                  <div className='min-w-0'>
                    <p className='font-medium tracking-tight'>{title}</p>
                    <p className='text-[15px] leading-normal text-deep-blue-600'>
                      {description}
                    </p>
                  </div>
                  <ArrowUpRight
                    size={16}
                    className='arrow-nudge shrink-0 text-deep-blue-400 group-hover:text-azure-radiance-700'
                    aria-hidden='true'
                  />
                </Link>
              ),
            }))}
          />
          <p className='mt-6 text-base leading-[1.8] text-deep-blue-700'>
            If you share these interests or have an ambitious idea to discuss,{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className={`inline-accent-blue font-medium underline underline-offset-4 ${FOCUS_RING}`}
            >
              let’s get in touch.
            </a>
          </p>
        </section>
      </div>
    </article>
  );
}
