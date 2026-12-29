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
            I come from Bernalda, a small town in Basilicata, in southern Italy.
          </p>
          <p className='mt-4 text-base leading-[1.75] text-deep-blue-700'>
            I studied computer engineering at the University of Basilicata,
            where I had the opportunity to explore the principles behind
            computing and develop a more structured way of approaching complex
            problems. My interests extend across science, technology, and
            design, particularly where these disciplines meet.
          </p>
          <p className='mt-4 text-base leading-[1.75] text-deep-blue-700'>
            Moving from Bernalda to Pisa was a natural next step for me. I enjoy
            putting myself in unfamiliar environments and taking on new
            challenges. I’m competitive by nature, and I find a great deal of
            satisfaction in setting ambitious goals, pushing my own limits, and
            working alongside people who challenge the way I think. Moving away
            from home was an opportunity to grow, both personally and as an
            engineer.
          </p>
        </section>

        <section aria-labelledby='startup-mindset'>
          <h2 id='startup-mindset' className={HEADING_CLASS}>
            Growing up inspired by San Francisco
          </h2>
          <p className={LEAD_CLASS}>
            Ever since I was a child growing up in Bernalda, I’ve been
            fascinated by what was happening in San Francisco and Silicon
            Valley.
          </p>
          <p className='mt-4 text-base leading-[1.75] text-deep-blue-700'>
            I was drawn to the stories of people who started with an idea, built
            a company around it, and changed the way entire industries worked.
            That culture of ambition, experimentation, and questioning
            established conventions has had a lasting influence on what I want
            to do with my life.
          </p>
          <p className='mt-4 text-base leading-[1.75] text-deep-blue-700'>
            The startup ecosystem continues to excite me for the same reasons. I
            love the combination of technical ingenuity, entrepreneurship, and
            the determination it takes to bring something entirely new into the
            world. My ambition is to build companies that challenge the status
            quo, take on problems worth solving, and create products that make a
            lasting difference.
          </p>
          <p className='mt-4 text-base leading-[1.75] text-deep-blue-700'>
            I’m interested in the whole process, from identifying a problem
            worth solving and questioning the initial assumptions to designing a
            solution, building it, and seeing how it performs in practice. The
            pace of change, the freedom to experiment, and the opportunity to
            take ownership are all aspects of startup culture that appeal to me.
            I want to keep learning, trying difficult things, and contributing
            to products that have a meaningful impact.
          </p>
          <p className='mt-4 text-base leading-[1.75] text-deep-blue-700'>
            Today, I’m building infrastructure and products at{' '}
            <a
              href='https://ganiga.ai/'
              target='_blank'
              rel='noopener noreferrer'
              className={`inline-accent-blue group whitespace-nowrap font-medium ${FOCUS_RING}`}
            >
              <GanigaMark className='inline-social-icon' />{' '}
              <span className='underline decoration-azure-radiance-400/50 underline-offset-4 group-hover:decoration-current'>
                Ganiga Innovation
              </span>
            </a>
            , where I have the opportunity to bring those interests together.
            I’m especially drawn to ambitious technical problems, the decisions
            that shape a product as it grows, and the details that make a system
            useful beyond the prototype. I enjoy having to think about both the
            engineering behind a solution and the people who will ultimately
            rely on it.
          </p>
        </section>

        <section aria-labelledby='my-approach'>
          <h2 id='my-approach' className={HEADING_CLASS}>
            How I think and build
          </h2>
          <p className={LEAD_CLASS}>
            Two of the people who have most influenced the way I think are
            Charlie Munger and Warren Buffett.
          </p>
          <p className='mt-4 text-base leading-[1.75] text-deep-blue-700'>
            I’m particularly interested in their emphasis on mental models,
            independent judgment, understanding incentives, and thinking in
            decades. I find the idea of building a broad understanding of the
            world, drawing connections between different disciplines, and
            letting knowledge compound over time incredibly powerful.
          </p>
          <p className='mt-4 text-base leading-[1.75] text-deep-blue-700'>
            I also admire Elon Musk’s relentlessness, his willingness to take on
            unusually difficult problems, and his insistence on seeing ambitious
            ideas through to execution. These influences shape my own ambitions.
            I want to develop the patience to think long term, the independence
            to question conventional wisdom, and the drive to act decisively
            when it is time to build.
          </p>
          <p className='mt-4 text-base leading-[1.75] text-deep-blue-700'>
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
            someone will actually use.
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
