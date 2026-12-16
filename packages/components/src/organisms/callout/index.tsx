import type { ReactNode } from 'react';

type Props = {
  title: ReactNode;
  description: ReactNode;
  action: ReactNode;
  analyticsLocation?: string;
};

export const Callout = ({
  title,
  description,
  action,
  analyticsLocation,
}: Props) => (
  <section
    data-analytics-location={analyticsLocation}
    className='mx-4 mb-16 mt-20 rounded-[32px] bg-[radial-gradient(ellipse_at_50%_100%,var(--color-azure-radiance-100),var(--color-white)_75%)] px-6 py-20 text-center sm:mx-10 sm:py-24'
  >
    <h2 className='mx-auto max-w-[700px] text-[clamp(2rem,5vw,3.5rem)] font-semibold leading-[1.08] tracking-[-0.045em] text-deep-blue-900'>
      {title}
    </h2>
    <p className='mx-auto mb-6.5 mt-2.5 max-w-[460px] text-[15px] leading-[1.6] text-deep-blue-600'>
      {description}
    </p>
    {action}
  </section>
);
