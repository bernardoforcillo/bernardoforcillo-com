import { CircuitBoard, Layers3, Microscope, Workflow } from 'lucide-react';
import { PRACTICE } from '../data';

const icons = {
  research: Microscope,
  infrastructure: Layers3,
  products: CircuitBoard,
  problems: Workflow,
};

export const PracticeSection = () => (
  <section
    aria-labelledby='practice-title'
    className='px-6 py-20 sm:px-10 sm:py-24'
  >
    <div className='grid gap-6 lg:grid-cols-[1fr_1.35fr] lg:gap-16'>
      <div>
        <p className='mb-4 text-sm font-medium text-azure-radiance-700'>
          How I work
        </p>
        <h2
          id='practice-title'
          className='max-w-[14ch] text-[clamp(2.4rem,5vw,4rem)] font-semibold leading-[1.02] tracking-[-0.055em]'
        >
          From question to system.
        </h2>
        <p className='mt-5 max-w-[39ch] text-base leading-7 text-deep-blue-600'>
          Research, product thinking and deep engineering belong together. I
          work across all three, from infrastructure to the interface people
          touch.
        </p>
      </div>
      <ul className='grid gap-3 sm:grid-cols-2'>
        {PRACTICE.map((item) => {
          const Icon = icons[item.key];
          return (
            <li
              key={item.key}
              className='rounded-2xl border border-deep-blue-200 bg-deep-blue-50 p-5 sm:p-6'
            >
              <div className='mb-6 flex items-center justify-between'>
                <Icon
                  size={28}
                  strokeWidth={1.5}
                  className='text-azure-radiance-700'
                  aria-hidden='true'
                />
              </div>
              <h3 className='text-lg font-semibold leading-tight tracking-[-0.025em]'>
                {item.title}
              </h3>
              <p className='mt-2 text-sm leading-6 text-deep-blue-600'>
                {item.text}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  </section>
);
