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
    className='px-6 py-10 sm:px-10 sm:py-12'
  >
    <div className='grid gap-6'>
      <div>
        <h2
          id='practice-title'
          className='text-base font-semibold tracking-tight'
        >
          How I work
        </h2>
        <p className='mt-2 max-w-[65ch] text-sm leading-6 text-deep-blue-600'>
          Research, product thinking and deep engineering belong together. I
          work across all three, from infrastructure to the interface people
          touch.
        </p>
      </div>
      <ul className='grid gap-x-10 gap-y-7 sm:grid-cols-2'>
        {PRACTICE.map((item) => {
          const Icon = icons[item.key];
          return (
            <li key={item.key}>
              <Icon
                size={20}
                strokeWidth={1.6}
                className='mb-2.5 text-azure-radiance-700'
                aria-hidden='true'
              />
              <h3 className='text-[15px] font-medium leading-tight tracking-tight'>
                {item.title}
              </h3>
              <p className='mt-1.5 text-sm leading-6 text-deep-blue-600'>
                {item.text}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  </section>
);
