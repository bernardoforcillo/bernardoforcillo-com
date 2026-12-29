import { FOCUS_RING } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, Box, Network, ShieldCheck } from 'lucide-react';
import { featuredProjects } from '../featured';

type FeaturedProject = {
  projectSlug: string;
  title: string;
  description: string;
  stack: readonly string[];
  date?: string;
};

function ProjectArtwork({ slug }: { slug: string }) {
  if (slug === 'ward') {
    return (
      <div className='project-artwork project-artwork-ward' aria-hidden='true'>
        <div className='project-terminal'>
          <div className='project-terminal-bar'>
            <span className='flex gap-1.5'>
              <i />
              <i />
              <i />
            </span>
            <span>ward · terminal</span>
          </div>
          <div className='space-y-3 p-5 font-mono text-xs leading-relaxed sm:text-sm'>
            <p>
              <span className='text-[#9cbaf8]'>$</span> ward scan .
            </p>
            <p className='text-[#a5aebc]'>Software supply chain</p>
            <div className='grid gap-2 border-t border-white/10 pt-3'>
              <div className='flex items-center justify-between'>
                <span>Components</span>
                <Box size={15} />
              </div>
              <div className='flex items-center justify-between'>
                <span>Vulnerability findings</span>
                <ShieldCheck size={15} />
              </div>
              <div className='flex items-center justify-between text-[#9cbaf8]'>
                <span>SBOM + VEX</span>
                <ArrowUpRight size={15} />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
  if (slug === 'amaro') {
    return (
      <div className='project-artwork project-artwork-amaro' aria-hidden='true'>
        <div className='project-stack'>
          <div className='project-stack-node'>
            <Network size={20} />
            <span>net/http</span>
          </div>
          <span className='project-stack-connector' />
          <div className='project-stack-node project-stack-primary'>
            <span className='font-semibold tracking-tight'>amaro</span>
            <span className='font-mono text-[10px]'>routing · middleware</span>
          </div>
          <span className='project-stack-connector' />
          <div className='grid w-full grid-cols-2 gap-3'>
            <div className='project-stack-node'>ConnectRPC</div>
            <div className='project-stack-node'>React / Vite</div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className='project-artwork project-artwork-amaro' aria-hidden='true'>
      <Box size={72} strokeWidth={1} />
    </div>
  );
}

export const ProjectCards = ({
  projects,
}: { projects: readonly FeaturedProject[] }) => (
  <ul className='grid gap-4'>
    {projects.map((project) => (
      <li key={project.projectSlug} className='min-w-0'>
        <Link
          to='/projects/$projectSlug'
          params={{ projectSlug: project.projectSlug }}
          className={`project-card group grid h-full items-center gap-3 rounded-3xl p-3 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] ${FOCUS_RING}`}
        >
          <ProjectArtwork slug={project.projectSlug} />
          <div className='p-3 sm:p-4'>
            <div className='flex items-start justify-between gap-4'>
              <h3 className='text-lg font-semibold leading-tight tracking-tight'>
                {project.projectSlug === 'ward' ? 'Ward' : project.title}
              </h3>
              <span className='project-card-arrow flex size-9 shrink-0 items-center justify-center rounded-full'>
                <ArrowUpRight
                  size={18}
                  className='arrow-nudge'
                  aria-hidden='true'
                />
              </span>
            </div>
            <p className='mt-2 text-sm leading-6 text-deep-blue-600'>
              {project.description}
            </p>
            <ul className='mt-5 flex flex-wrap gap-2' aria-label='Technologies'>
              {project.stack.slice(0, 4).map((tag) => (
                <li
                  key={tag}
                  className='project-chip rounded-full px-2.5 py-1 text-[11px] font-medium'
                >
                  {tag}
                </li>
              ))}
            </ul>
          </div>
        </Link>
      </li>
    ))}
  </ul>
);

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
      <ul className='-mx-2 grid gap-1'>
        {featuredProjects(projects).map((project) => {
          const Icon =
            project.projectSlug === 'ward'
              ? ShieldCheck
              : project.projectSlug === 'amaro'
                ? Network
                : Box;
          return (
            <li key={project.projectSlug}>
              <Link
                to='/projects/$projectSlug'
                params={{ projectSlug: project.projectSlug }}
                className={`${FOCUS_RING} group grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3.5 rounded-2xl px-2 py-3 transition-colors hover:bg-deep-blue-50`}
              >
                <span
                  className={`project-icon flex size-10 items-center justify-center rounded-xl ${project.projectSlug === 'ward' ? 'project-icon-ward' : 'project-icon-amaro'}`}
                >
                  <Icon size={20} strokeWidth={1.7} aria-hidden='true' />
                </span>
                <div className='min-w-0'>
                  <h3 className='text-[15px] font-medium tracking-tight'>
                    {project.projectSlug === 'ward' ? 'Ward' : project.title}
                  </h3>
                  <p className='text-sm leading-normal text-deep-blue-600'>
                    {project.projectSlug === 'ward'
                      ? 'Open-source SBOM and vulnerability analysis.'
                      : project.projectSlug === 'amaro'
                        ? 'High-performance Go web framework.'
                        : project.description}
                  </p>
                </div>
                <ArrowUpRight
                  size={16}
                  aria-hidden='true'
                  className='arrow-nudge shrink-0 text-deep-blue-400 group-hover:text-azure-radiance-700'
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
};
