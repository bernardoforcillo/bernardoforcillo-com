import { FOCUS_RING } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import {
  ArrowUpRight,
  Box,
  type LucideIcon,
  Network,
  ShieldCheck,
} from 'lucide-react';
import { featuredProjects } from '../featured';
import { ROW_CLASS, RowList } from '../row-list';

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
      aria-label='Selected work'
      className='px-6 py-10 sm:px-10 sm:py-12'
    >
      <div className='mb-5 flex items-center justify-between gap-4'>
        <h2 className='text-base font-semibold tracking-tight'>
          Selected work
        </h2>
        <Link
          to='/projects'
          className={`${FOCUS_RING} inline-flex items-center gap-1 rounded-full text-sm text-deep-blue-600 hover:text-azure-radiance-700`}
        >
          All projects{' '}
          <ArrowUpRight size={14} className='arrow-nudge' aria-hidden='true' />
        </Link>
      </div>
      <RowList
        rows={featuredProjects(projects).map((project) => {
          const row = PROJECT_ROWS[project.projectSlug];
          const Icon = row?.icon ?? Box;
          return {
            key: project.projectSlug,
            content: (
              <Link
                to='/projects/$projectSlug'
                params={{ projectSlug: project.projectSlug }}
                className={`${ROW_CLASS} ${FOCUS_RING}`}
              >
                <span
                  className={`flex size-11 items-center justify-center rounded-xl ${row?.tile ?? 'project-icon-amaro'}`}
                >
                  <Icon size={22} strokeWidth={1.7} aria-hidden='true' />
                </span>
                <div className='min-w-0'>
                  <h3 className='w-fit text-base font-medium tracking-tight'>
                    {row?.name ?? project.title}
                  </h3>
                  <p className='text-[15px] leading-normal text-deep-blue-600'>
                    {row?.summary ?? project.description}
                  </p>
                </div>
                <ArrowUpRight
                  size={16}
                  aria-hidden='true'
                  className='arrow-nudge shrink-0 text-deep-blue-400 group-hover:text-azure-radiance-700'
                />
              </Link>
            ),
          };
        })}
      />
    </section>
  );
};
