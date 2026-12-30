import { PRACTICE } from '../data';

export const PracticeSection = () => (
  <section
    aria-labelledby='practice-title'
    className='px-6 py-10 sm:px-10 sm:py-12'
  >
    <h2 id='practice-title' className='text-base font-semibold tracking-tight'>
      How I work
    </h2>
    <p className='mt-5 text-[clamp(1.25rem,5vw,1.5rem)] font-medium leading-[1.36] tracking-[-0.022em] text-pretty'>
      Research, product thinking and deep engineering belong together. I work
      across all three, from infrastructure to the interface people touch.
    </p>
    <dl className='mt-9 grid gap-6'>
      {PRACTICE.map((item) => (
        <div key={item.title} className='grid gap-x-8 gap-y-1 sm:grid-cols-2'>
          <dt className='text-[15px] font-medium leading-normal tracking-tight'>
            {item.title}
          </dt>
          <dd className='text-[15px] leading-normal text-deep-blue-600'>
            {item.text}
          </dd>
        </div>
      ))}
    </dl>
  </section>
);
