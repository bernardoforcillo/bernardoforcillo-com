import { FOCUS_RING } from '@monorepo/components';
import GanigaMark from '~/assets/icons/ganiga-mark';
import { EXPERIENCE } from '../data';

const LOGOS = { ganiga: GanigaMark };

export const ExperienceSection = () => (
  <section
    aria-labelledby='experience-title'
    className='px-6 py-10 sm:px-10 sm:py-12'
  >
    <h2
      id='experience-title'
      className='mb-5 text-base font-semibold tracking-tight'
    >
      Experience
    </h2>
    <ul className='-mx-2 grid gap-1'>
      {EXPERIENCE.map((item) => {
        const Logo = LOGOS[item.logo];
        return (
          <li key={item.company}>
            <a
              href={item.href}
              target='_blank'
              rel='noopener noreferrer'
              className={`${FOCUS_RING} group grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3.5 rounded-2xl px-2 py-3 transition-colors hover:bg-deep-blue-50`}
            >
              <span className='project-icon flex size-10 items-center justify-center rounded-xl border border-deep-blue-200 bg-white'>
                <Logo className='size-6.5' />
              </span>
              <div className='min-w-0'>
                <h3 className='text-[15px] font-medium tracking-tight'>
                  {item.role}
                </h3>
                <p className='text-sm leading-normal text-deep-blue-600'>
                  {item.company}
                </p>
              </div>
              <p className='text-[13px] text-deep-blue-600'>{item.period}</p>
            </a>
          </li>
        );
      })}
    </ul>
  </section>
);
