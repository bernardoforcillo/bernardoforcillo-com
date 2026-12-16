import type { ReactNode } from 'react';

type Props = {
  title: string;
  subtitle: string;
  introduction: ReactNode;
  current: ReactNode;
  actions: ReactNode;
  metadata?: ReactNode;
};

export const Introduction = ({
  title,
  subtitle,
  introduction,
  current,
  actions,
  metadata,
}: Props) => (
  <section>
    <div className='animate-rise mx-auto max-w-[760px] px-6 pb-12 pt-16 sm:px-10 sm:pb-16 sm:pt-24'>
      <h1 className='text-[clamp(2.75rem,7vw,4.5rem)] font-semibold leading-[1.05] tracking-[-0.055em] text-deep-blue-900'>
        {title}
      </h1>
      <p className='mt-3 text-sm font-medium text-deep-blue-600'>{subtitle}</p>
      <p className='mt-8 text-[clamp(1.25rem,2.7vw,1.75rem)] leading-[1.5] tracking-[-0.025em] text-deep-blue-800'>
        {introduction}
      </p>
      <p className='mt-6 max-w-[58ch] text-base leading-7 text-deep-blue-600'>
        {current}
      </p>
      <div className='mt-8 flex flex-wrap gap-3'>{actions}</div>
      {metadata ? (
        <p className='mt-10 text-xs font-medium tracking-wide text-deep-blue-600'>
          {metadata}
        </p>
      ) : null}
    </div>
  </section>
);
