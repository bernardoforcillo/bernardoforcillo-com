import { PageHeader } from '@monorepo/components';
import { ContentRow } from '@monorepo/components';
import { ROW_CLASS } from '@monorepo/components';
import { Link, createFileRoute } from '@tanstack/react-router';
import { FolderCode } from 'lucide-react';
import { projects } from '~/content';
import { formatDate } from '~/lib/format-date';
import { buildBreadcrumbJsonLd, pageHead } from '~/lib/seo';
import { ClosingCtaSection } from '~/templates/home/closing-cta-section';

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

      <section>
        {projects.map((project) => (
          <Link
            key={project.projectSlug}
            to='/projects/$projectSlug'
            params={{ projectSlug: project.projectSlug }}
            className={ROW_CLASS}
          >
            <ContentRow
              title={project.title}
              description={project.description}
              meta={formatDate(project.date)}
              tags={project.stack}
            />
          </Link>
        ))}
      </section>
      <ClosingCtaSection />
    </div>
  );
}
