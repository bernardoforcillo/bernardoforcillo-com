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
  <ul className='grid gap-5 md:grid-cols-2'>
    {projects.map((project) => (
      <li key={project.projectSlug} className='min-w-0'>
        <Link
          to='/projects/$projectSlug'
          params={{ projectSlug: project.projectSlug }}
          className={`project-card group block h-full rounded-[24px] p-3 ${FOCUS_RING}`}
        >
          <ProjectArtwork slug={project.projectSlug} />
          <div className='p-4 sm:p-5'>
            <div className='flex items-start justify-between gap-4'>
              <h3 className='text-2xl font-semibold leading-tight tracking-[-0.035em]'>
                {project.projectSlug === 'ward' ? 'Ward' : project.title}
              </h3>
              <span className='project-card-arrow flex size-9 shrink-0 items-center justify-center rounded-full'>
                <ArrowUpRight size={18} aria-hidden='true' />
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
      className='work-section mx-3 rounded-[28px] px-5 py-10 sm:mx-5 sm:px-8 sm:py-14 lg:px-11'
    >
      <div className='mb-8 flex flex-wrap items-end justify-between gap-5'>
        <div>
          <p className='mb-3 text-sm font-medium text-[#aebedf]'>
            Open source & engineering
          </p>
          <h2 className='text-[clamp(2rem,5vw,3.8rem)] font-semibold leading-none tracking-[-0.05em] text-white'>
            Selected work
          </h2>
        </div>
        <Link
          to='/projects'
          className={`inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2.5 text-sm font-medium text-white hover:bg-white/10 ${FOCUS_RING}`}
        >
          All projects <ArrowUpRight size={16} aria-hidden='true' />
        </Link>
      </div>
      <ProjectCards projects={featuredProjects(projects)} />
    </section>
  );
};
