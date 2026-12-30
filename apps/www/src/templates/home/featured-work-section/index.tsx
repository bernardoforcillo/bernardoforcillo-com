import { FOCUS_RING } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import {
  ArrowUpRight,
  Box,
  type LucideIcon,
  Network,
  ShieldCheck,
} from 'lucide-react';
import { PROJECT_DEMOS } from '~/templates/projects/demos';
import { Disclosure } from '~/templates/ui/disclosure';
import { featuredProjects } from '../featured';

type FeaturedProject = {
  projectSlug: string;
  title: string;
  description: string;
  stack: readonly string[];
  date?: string;
};

/** How each project looks in a list; also on the Projects page. */
export const PROJECT_ROWS: Record<
  string,
  { name: string; icon: LucideIcon; tile: string; summary: string } | undefined
> = {
  ward: {
    name: 'Ward',
    icon: ShieldCheck,
    tile: 'project-icon-ward',
    summary: 'Open-source SBOM and vulnerability analysis.',
  },
  amaro: {
    name: 'Amaro',
    icon: Network,
    tile: 'project-icon-amaro',
    summary: 'High-performance Go web framework.',
  },
};

export const FeaturedWorkSection = ({
  projects,
}: { projects: readonly FeaturedProject[] }) => {
  if (projects.length === 0) return null;
  return (
    <section
      aria-label='What I’ve built'
      className='px-6 py-10 sm:px-10 sm:py-12'
    >
      <div className='mb-2 flex items-center justify-between gap-4'>
        <h2 className='text-base font-semibold tracking-tight'>
          What I’ve built
        </h2>
        <Link
          to='/projects'
          className={`${FOCUS_RING} inline-flex items-center gap-1 rounded-full text-sm text-deep-blue-600 hover:text-azure-radiance-700`}
        >
          All projects{' '}
          <ArrowUpRight size={14} className='arrow-nudge' aria-hidden='true' />
        </Link>
      </div>
      <div className='divide-y divide-deep-blue-200'>
        {featuredProjects(projects).map((project) => {
          const row = PROJECT_ROWS[project.projectSlug];
          const Icon = row?.icon ?? Box;
          const Demo = PROJECT_DEMOS[project.projectSlug];
          const name = row?.name ?? project.title;
          return (
            <Disclosure
              key={project.projectSlug}
              title={name}
              text={row?.summary ?? project.description}
              icon={
                <span
                  className={`flex size-13 shrink-0 items-center justify-center rounded-2xl ${row?.tile ?? 'project-icon-amaro'}`}
                >
                  <Icon size={25} strokeWidth={1.6} aria-hidden='true' />
                </span>
              }
            >
              <div className='pt-1 pb-8'>
                {Demo ? <Demo /> : null}
                <Link
                  to='/projects/$projectSlug'
                  params={{ projectSlug: project.projectSlug }}
                  className={`mt-5 inline-flex min-h-6 items-center gap-1 rounded-sm text-[15px] font-medium hover:text-azure-radiance-700 ${FOCUS_RING}`}
                >
                  More about {name}
                  <ArrowUpRight
                    size={15}
                    className='arrow-nudge'
                    aria-hidden='true'
                  />
                </Link>
              </div>
            </Disclosure>
          );
        })}
      </div>
    </section>
  );
};
