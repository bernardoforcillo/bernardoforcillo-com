import { SectionLabel } from '../../atoms/section-label';

type Props = {
  label: string;
  heading: string;
  description: string;
  items: readonly { key: string; title: string; text: string }[];
};

export const EditorialList = ({
  label,
  heading,
  description,
  items,
}: Props) => (
  <section aria-label={label}>
    <SectionLabel>
      <h2>{label}</h2>
    </SectionLabel>
    <div className='grid gap-12 px-6 sm:px-10 md:grid-cols-[1fr_1fr] md:gap-20'>
      <div className='flex flex-col gap-6'>
        <p className='text-[clamp(2rem,4vw,3rem)] font-semibold leading-[1.08] tracking-[-0.045em] text-deep-blue-900'>
          {heading}
        </p>
        <p className='max-w-[42ch] text-[15px] leading-[1.7] text-deep-blue-600'>
          {description}
        </p>
      </div>
      <ul>
        {items.map((item) => (
          <li
            key={item.key}
            className='grid gap-1 border-t border-deep-blue-100 py-5 first:border-t-0 first:pt-1'
          >
            <h3 className='text-[15px] font-semibold text-deep-blue-900'>
              {item.title}
            </h3>
            <p className='text-[15px] leading-[1.6] text-deep-blue-600'>
              {item.text}
            </p>
          </li>
        ))}
      </ul>
    </div>
  </section>
);
