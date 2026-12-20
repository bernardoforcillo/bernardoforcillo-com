import { PageHeader } from '@monorepo/components';
import { createFileRoute } from '@tanstack/react-router';
import { FolderCode } from 'lucide-react';
import { projects } from '~/content';
import { buildBreadcrumbJsonLd, pageHead } from '~/lib/seo';
import { ClosingCtaSection } from '~/templates/home/closing-cta-section';
import { ProjectCards } from '~/templates/home/featured-work-section';

const DESCRIPTION = 'A showcase of my work, experiments, and contributions.';

export const Route = createFileRoute('/_default/projects/')({
  head: () =>
    pageHead({
      title: 'Projects',
      description: DESCRIPTION,
      path: '/projects',
      jsonLd: [
        buildBreadcrumbJsonLd([{ name: 'Projects', path: '/projects' }]),
      ],
    }),
  component: ProjectsIndexPage,
});

function ProjectsIndexPage() {
  return (
    <div className='relative'>
      <PageHeader
        icon={<FolderCode className='size-7' />}
        title='Projects'
        description='Explore the tools, experiments, and products I’ve built, from infrastructure to the interface.'
      />

      <section
        className='px-6 py-10 sm:px-10'
        aria-label='Open-source projects'
      >
        <h2 className='sr-only'>Open-source projects</h2>
        <ProjectCards projects={projects} />
      </section>
      <ClosingCtaSection />
    </div>
  );
}
