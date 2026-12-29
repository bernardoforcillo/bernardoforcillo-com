import { FOCUS_RING } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, Box } from 'lucide-react';
import type { ComponentType } from 'react';
import type { projects } from '~/content';
import { PROJECT_ROWS } from '~/templates/home/featured-work-section';
import { AmaroDemo } from '../amaro-demo';
import { WardDemo } from '../ward-demo';
import { projectFacts } from './facts';

type Project = (typeof projects)[number];

const DEMOS: Record<string, ComponentType | undefined> = {
  ward: WardDemo,
  amaro: AmaroDemo,
};

const LINK_CLASS = `group inline-flex min-h-6 items-center gap-1 rounded-sm font-medium text-deep-blue-900 hover:text-azure-radiance-700 ${FOCUS_RING}`;

export const ProjectEntry = ({ project }: { project: Project }) => {
  const row = PROJECT_ROWS[project.projectSlug];
  const Icon = row?.icon ?? Box;
  const Demo = DEMOS[project.projectSlug];
  const name = row?.name ?? project.title;
  const titleId = `project-${project.projectSlug}`;

  return (
    <article aria-labelledby={titleId}>
      <Link
        to='/projects/$projectSlug'
        params={{ projectSlug: project.projectSlug }}
        className={`group flex items-center gap-4 rounded-2xl ${FOCUS_RING}`}
      >
        <span
          className={`flex size-14 shrink-0 items-center justify-center rounded-2xl ${row?.tile ?? 'project-icon-amaro'}`}
        >
          <Icon size={27} strokeWidth={1.6} aria-hidden='true' />
        </span>
        <div className='min-w-0 flex-1'>
          <h2
            id={titleId}
            className='text-[22px] font-semibold leading-tight tracking-[-0.02em]'
          >
            {name}
          </h2>
          <p className='mt-0.5 text-[15px] text-deep-blue-600'>
            {projectFacts(project)}
          </p>
        </div>
        <ArrowUpRight
          size={18}
          aria-hidden='true'
          className='arrow-nudge shrink-0 text-deep-blue-400 group-hover:text-azure-radiance-700'
        />
      </Link>
      <p className='mt-5 text-base leading-[1.7] text-deep-blue-700 text-pretty'>
        {project.description}
      </p>
      {Demo ? (
        <div className='mt-6'>
          <Demo />
        </div>
      ) : null}
      <p className='mt-6 flex flex-wrap gap-x-5 gap-y-2 text-[15px]'>
        <Link
          to='/projects/$projectSlug'
          params={{ projectSlug: project.projectSlug }}
          className={LINK_CLASS}
        >
          More about {name}
        </Link>
        {project.repoUrl ? (
          <a
            href={project.repoUrl}
            target='_blank'
            rel='noopener noreferrer'
            className={LINK_CLASS}
          >
            <span className='sr-only'>{name} on </span>GitHub
            <ArrowUpRight
              size={14}
              className='arrow-nudge'
              aria-hidden='true'
            />
          </a>
        ) : null}
      </p>
    </article>
  );
};
