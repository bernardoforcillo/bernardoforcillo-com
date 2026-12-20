import { FOCUS_RING } from '@monorepo/components';
import { Link, createFileRoute } from '@tanstack/react-router';
import { latestWriting, projects } from '~/content';
import {
  SITE_DESCRIPTION,
  TITLE_ABSOLUTE,
  buildHomeJsonLdGraph,
  pageHead,
} from '~/lib/seo';
import { ClosingCtaSection } from '~/templates/home/closing-cta-section';
import { FeaturedWorkSection } from '~/templates/home/featured-work-section';
import { HeroSection } from '~/templates/home/hero-section';
import { LatestWritingSection } from '~/templates/home/latest-writing-section';
import { PracticeSection } from '~/templates/home/practice-section';

export const Route = createFileRoute('/_default/')({
  head: () =>
    pageHead({
      absoluteTitle: TITLE_ABSOLUTE,
      description: SITE_DESCRIPTION,
      path: '/',
      jsonLd: [buildHomeJsonLdGraph()],
    }),
  component: HomePage,
});

function HomePage() {
  return (
    <>
      <HeroSection />
      <FeaturedWorkSection projects={projects} />
      <PracticeSection />
      <section
        aria-labelledby='about-home'
        className='mx-4 mt-20 rounded-[28px] bg-white px-7 py-10 sm:mx-10 sm:p-12'
      >
        <p className='text-sm font-medium text-azure-radiance-700'>About me</p>
        <h2
          id='about-home'
          className='mt-3 max-w-[700px] text-[clamp(1.75rem,4vw,3rem)] font-semibold leading-[1.1] tracking-[-0.045em] text-deep-blue-900'
        >
          Curious about how I work?
        </h2>
        <p className='mt-4 max-w-[60ch] text-base leading-7 text-deep-blue-600'>
          A little more about my approach, what I’m building now, and where to
          find me.
        </p>
        <Link
          to='/about'
          className={`mt-6 inline-flex rounded-sm text-sm font-medium text-azure-radiance-700 ${FOCUS_RING}`}
        >
          More about me →
        </Link>
      </section>
      <LatestWritingSection items={latestWriting} />
      <section className='mx-4 mt-20 rounded-[28px] bg-white px-7 py-10 sm:mx-10 sm:p-12'>
        <h2 className='text-3xl font-semibold tracking-tight text-deep-blue-900'>
          Explore the Lab
        </h2>
        <p className='mt-4 max-w-[60ch] text-deep-blue-700'>
          Interactive experiments in software supply chains, infrastructure, and
          distributed systems.
        </p>
        <Link
          to='/lab'
          className={`${FOCUS_RING} mt-6 inline-flex rounded-sm text-sm font-medium text-azure-radiance-700`}
        >
          Try the experiments →
        </Link>
      </section>
      <ClosingCtaSection />
    </>
  );
}
