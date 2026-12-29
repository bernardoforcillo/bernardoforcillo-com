import { createFileRoute } from '@tanstack/react-router';
import { latestWriting, projects } from '~/content';
import {
  SITE_DESCRIPTION,
  TITLE_ABSOLUTE,
  buildHomeJsonLdGraph,
  pageHead,
} from '~/lib/seo';
import { ClosingCtaSection } from '~/templates/home/closing-cta-section';
import { ExperienceSection } from '~/templates/home/experience-section';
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
      <ExperienceSection />
      <FeaturedWorkSection projects={projects} />
      <PracticeSection />

      <LatestWritingSection items={latestWriting} />
      <ClosingCtaSection />
    </>
  );
}
