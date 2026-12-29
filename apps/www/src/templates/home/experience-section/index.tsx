import { FOCUS_RING } from '@monorepo/components';
import GanigaMark from '~/assets/icons/ganiga-mark';
import { EXPERIENCE } from '../data';
import { ROW_CLASS, RowList } from '../row-list';

const LOGOS = { ganiga: GanigaMark };

/** Also on the About page. */
export const ExperienceList = () => (
  <RowList
    rows={EXPERIENCE.map((item) => {
      const Logo = LOGOS[item.logo];
      return {
        key: item.company,
        content: (
          <a
            href={item.href}
            target='_blank'
            rel='noopener noreferrer'
            className={`${ROW_CLASS} ${FOCUS_RING}`}
          >
            <span className='flex size-11 items-center justify-center rounded-xl border border-deep-blue-200 bg-white'>
              <Logo className='size-7' />
            </span>
            <div className='min-w-0'>
              <h3 className='text-base font-medium tracking-tight'>
                {item.role}
              </h3>
              <p className='text-[15px] leading-normal text-deep-blue-600'>
                {item.company}
              </p>
            </div>
            <p className='text-[13px] text-deep-blue-600'>{item.period}</p>
          </a>
        ),
      };
    })}
  />
);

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
    <ExperienceList />
  </section>
);
