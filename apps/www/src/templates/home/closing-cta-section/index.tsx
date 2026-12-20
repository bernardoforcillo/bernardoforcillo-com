import { BUTTON_PRIMARY } from '@monorepo/components';
import { ArrowUpRight } from 'lucide-react';
import { CONTACT_EMAIL } from '~/lib/seo';

export const ClosingCtaSection = () => (
  <section
    data-analytics-location='home_cta'
    className='contact-section mx-6 my-12 rounded-[28px] px-6 py-9 sm:mx-10 sm:px-8 sm:py-12'
  >
    <div className='mx-auto max-w-[740px] text-center'>
      <h2 className='text-[clamp(1.5rem,4vw,2rem)] font-semibold leading-tight tracking-[-0.035em] text-balance'>
        Let’s work together.
      </h2>
      <p className='mx-auto mt-3 max-w-[42ch] text-sm leading-6 text-deep-blue-600'>
        I enjoy ambitious technical problems and conversations about what comes
        next.
      </p>
      <a
        href={`mailto:${CONTACT_EMAIL}`}
        className={`${BUTTON_PRIMARY} mt-6 max-w-full break-all`}
      >
        Get in touch <ArrowUpRight size={16} aria-hidden='true' />
      </a>
      <p className='mt-3 break-all text-sm text-deep-blue-600'>
        {CONTACT_EMAIL}
      </p>
    </div>
  </section>
);
