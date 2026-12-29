import { PageHeader } from '@monorepo/components';
import { createFileRoute } from '@tanstack/react-router';
import { FolderCode } from 'lucide-react';
import { projects } from '~/content';
import { buildBreadcrumbJsonLd, pageHead } from '~/lib/seo';
import { ClosingCtaSection } from '~/templates/home/closing-cta-section';
import { ProjectEntry } from '~/templates/projects/project-entry';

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

      <div className='grid gap-20 px-6 py-12 sm:px-10 sm:py-14'>
        {projects.map((project) => (
          <ProjectEntry key={project.projectSlug} project={project} />
        ))}
      </div>
      <ClosingCtaSection />
    </div>
  );
}
