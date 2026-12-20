import { FOCUS_RING } from '@monorepo/components';
import { Link, createFileRoute } from '@tanstack/react-router';
import {
  ArrowUpRight,
  BookOpen,
  CircuitBoard,
  FlaskConical,
  FolderCode,
  Layers3,
  MapPin,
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
    <>
      <article className='animate-rise px-6 pb-8 pt-14 sm:px-10 sm:pt-20'>
        <header className='about-intro grid items-center gap-8 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,0.9fr)] sm:gap-10'>
          <div>
            <h1 className='text-[clamp(2.15rem,6vw,3.35rem)] font-semibold leading-tight tracking-[-0.05em]'>
              Hi, I’m Bernardo.
            </h1>
            <p className='mt-5 max-w-[42ch] text-[clamp(1.05rem,2.4vw,1.2rem)] leading-[1.7] text-deep-blue-600'>
              I’m a software engineer from Bernalda, now based in Pisa. I’m
              driven by curiosity, competition, and the challenge of turning
              ambitious ideas into real products.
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
                    className={`about-social glass-secondary group inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium ${FOCUS_RING}`}
                    aria-label={profile.label}
                  >
                    {profile.icon}
                    <span>{profile.label}</span>
                    <ArrowUpRight
                      size={12}
                      className='text-deep-blue-500'
                      aria-hidden='true'
                    />
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <figure className='about-portrait glass-surface mx-auto w-full max-w-[290px] rounded-[30px] p-2.5 sm:mx-0'>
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
              <span>Bernardo Forcillo</span>
            </figcaption>
          </figure>
        </header>

        <div className='about-story mx-auto mt-14 max-w-[640px] space-y-12 sm:mt-16'>
          <section aria-labelledby='my-story'>
            <h2
              id='my-story'
              className='mb-4 text-lg font-semibold tracking-tight'
            >
              My story
            </h2>
            <p className='text-base leading-[1.8] text-deep-blue-700'>
              I come from Bernalda, a small town in Basilicata, in southern
              Italy. I studied computer engineering at the University of
              Basilicata, where I had the opportunity to explore the principles
              behind computing and develop a more structured way of approaching
              complex problems. My interests extend across science, technology,
              and design, particularly where these disciplines meet.
            </p>
            <div className='about-journey-frame glass-surface mt-6 rounded-[24px] px-5 pb-5 pt-10 sm:px-6 sm:pb-6 sm:pt-12'>
              <div className='flex flex-wrap items-end justify-between gap-x-4 gap-y-12'>
                <div className='min-w-0'>
                  <p className='text-sm font-semibold text-deep-blue-900'>
                    From Basilicata to Tuscany
                  </p>
                  <p className='mt-1 text-xs text-deep-blue-600'>
                    Hover or tap to replay
                  </p>
                </div>
                <div className='text-base leading-relaxed sm:text-lg'>
                  <LocationJourney />
                </div>
              </div>
            </div>
            <p className='mt-5 text-base leading-[1.8] text-deep-blue-700'>
              I decided to move to Pisa because I enjoy putting myself in
              unfamiliar environments and taking on new challenges. I’m
              competitive by nature, and I find a great deal of satisfaction in
              setting ambitious goals, pushing my own limits, and working
              alongside people who challenge the way I think. Moving away from
              home was an opportunity to grow, both personally and as an
              engineer.
            </p>
          </section>

          <section aria-labelledby='startup-mindset'>
            <h2
              id='startup-mindset'
              className='mb-4 text-lg font-semibold tracking-tight'
            >
              Growing up inspired by San Francisco
            </h2>
            <p className='text-base leading-[1.8] text-deep-blue-700'>
              Ever since I was a child growing up in Bernalda, I’ve been
              fascinated by what was happening in San Francisco and Silicon
              Valley. I was drawn to the stories of people who started with an
              idea, built a company around it, and changed the way entire
              industries worked. That culture of ambition, experimentation, and
              questioning established conventions has had a lasting influence on
              what I want to do with my life.
            </p>
            <p className='mt-4 text-base leading-[1.8] text-deep-blue-700'>
              The startup ecosystem continues to excite me for the same reasons.
              I love the combination of technical ingenuity, entrepreneurship,
              and the determination it takes to bring something entirely new
              into the world. My ambition is to build companies that challenge
              the status quo, take on problems worth solving, and create
              products that make a lasting difference.
            </p>
            <p className='mt-4 text-base leading-[1.8] text-deep-blue-700'>
              I’m interested in the whole process, from identifying a problem
              worth solving and questioning the initial assumptions to designing
              a solution, building it, and seeing how it performs in practice.
              The pace of change, the freedom to experiment, and the opportunity
              to take ownership are all aspects of startup culture that appeal
              to me. I want to keep learning, trying difficult things, and
              contributing to products that have a meaningful impact.
            </p>
          </section>

          <section aria-labelledby='currently'>
            <h2
              id='currently'
              className='mb-4 text-lg font-semibold tracking-tight'
            >
              Currently
            </h2>
            <a
              href='https://ganiga.ai'
              target='_blank'
              rel='noopener noreferrer'
              className={`about-work-link glass-surface group flex items-center gap-4 rounded-[22px] p-4 sm:p-5 ${FOCUS_RING}`}
            >
              <span
                className='about-work-icon flex size-12 shrink-0 items-center justify-center rounded-[16px]'
                aria-hidden='true'
              >
                <Layers3 size={24} strokeWidth={1.7} />
              </span>
              <div className='min-w-0 flex-1'>
                <h3 className='text-base font-semibold tracking-tight'>
                  Ganiga Innovation
                </h3>
                <p className='mt-1 text-sm leading-6 text-deep-blue-600'>
                  Building infrastructure and products
                </p>
              </div>
              <ArrowUpRight
                size={17}
                className='shrink-0 text-deep-blue-500 transition-colors group-hover:text-azure-radiance-700'
                aria-hidden='true'
              />
            </a>
            <p className='mt-5 text-base leading-[1.8] text-deep-blue-700'>
              Working at Ganiga gives me the opportunity to bring those
              interests together. I’m especially drawn to ambitious technical
              problems, the decisions that shape a product as it grows, and the
              details that make a system useful beyond the prototype. I enjoy
              having to think about both the engineering behind a solution and
              the people who will ultimately rely on it.
            </p>
          </section>

          <section aria-labelledby='my-approach'>
            <h2
              id='my-approach'
              className='mb-4 text-lg font-semibold tracking-tight'
            >
              How I think and build
            </h2>
            <p className='text-base leading-[1.8] text-deep-blue-700'>
              Two of the people who have most influenced the way I think are
              Charlie Munger and Warren Buffett. I’m particularly interested in
              their emphasis on mental models, independent judgment,
              understanding incentives, and thinking in decades. I find the idea
              of building a broad understanding of the world, drawing
              connections between different disciplines, and letting knowledge
              compound over time incredibly powerful.
            </p>
            <p className='mt-4 text-base leading-[1.8] text-deep-blue-700'>
              I also admire Elon Musk’s relentlessness, his willingness to take
              on unusually difficult problems, and his insistence on seeing
              ambitious ideas through to execution. These influences shape my
              own ambitions. I want to develop the patience to think long term,
              the independence to question conventional wisdom, and the drive to
              act decisively when it is time to build.
            </p>
            <p className='mt-4 text-base leading-[1.8] text-deep-blue-700'>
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
            <blockquote className='about-quote mt-7 rounded-2xl border border-deep-blue-200 px-5 py-5 sm:px-6'>
              <p className='text-lg font-semibold leading-relaxed tracking-tight text-deep-blue-900'>
                Be relentless. Act different.{' '}
                <span className='inline-accent-blue'>
                  Ship fast <Rocket size={17} aria-hidden='true' />
                </span>
                .
              </p>
              <p className='mt-2 text-sm leading-6 text-deep-blue-600'>
                A reminder to stay curious, think independently, and keep moving
                from ideas to things that work.
              </p>
            </blockquote>
          </section>

          <section aria-labelledby='discover-more'>
            <h2
              id='discover-more'
              className='mb-4 text-lg font-semibold tracking-tight'
            >
              Explore further
            </h2>
            <ul className='grid gap-3 sm:grid-cols-2'>
              {DISCOVER.map(({ to, title, description, icon: Icon }) => (
                <li key={to}>
                  <Link
                    to={to}
                    className={`about-discover glass-surface group flex h-full flex-col gap-3 rounded-[22px] p-5 ${FOCUS_RING}`}
                  >
                    <div className='flex items-center justify-between gap-2'>
                      <Icon
                        size={22}
                        strokeWidth={1.6}
                        className='text-azure-radiance-700'
                        aria-hidden='true'
                      />
                      <ArrowUpRight
                        size={15}
                        className='text-deep-blue-500 transition-colors group-hover:text-azure-radiance-700'
                        aria-hidden='true'
                      />
                    </div>
                    <div>
                      <h3 className='font-semibold tracking-tight'>{title}</h3>
                      <p className='mt-1 text-sm leading-6 text-deep-blue-600'>
                        {description}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </article>
      <ClosingCtaSection />
    </>
  );
}
