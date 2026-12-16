import { FeatureGrid, type LinkComponent } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { featuredProjects } from '../featured';

type FeaturedProject = {
  projectSlug: string;
  title: string;
  description: string;
  stack: readonly string[];
  date?: string;
};

const RouterLink = Link as unknown as LinkComponent;

export const FeaturedWorkSection = ({
  projects,
}: {
  projects: readonly FeaturedProject[];
}) => {
  if (projects.length === 0) return null;

  return (
    <FeatureGrid
      Link={RouterLink}
      title='Selected work'
      allHref='/projects'
      allLabel='all projects'
      items={featuredProjects(projects).map((project) => ({
        key: project.projectSlug,
        href: '/projects/$projectSlug',
        params: { projectSlug: project.projectSlug },
        title: project.title,
        description: project.description,
        metadata: [
          ...(project.stack.length
            ? [project.stack.join(' / ').toLowerCase()]
            : []),
          ...(project.date ? [project.date.slice(0, 4)] : []),
        ],
      }))}
    />
  );
};
