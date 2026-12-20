import { BUTTON_PRIMARY } from '@monorepo/components';
import { ArrowUpRight } from 'lucide-react';
import { CONTACT_EMAIL } from '~/lib/seo';

export const ClosingCtaSection = () => (
  <section
    data-analytics-location='home_cta'
    className='contact-section mx-3 my-16 rounded-[28px] px-6 py-14 sm:mx-5 sm:px-10 sm:py-20'
  >
    <div className='mx-auto max-w-[740px] text-center'>
      <h2 className='text-[clamp(2.4rem,6vw,4.6rem)] font-semibold leading-[1.02] tracking-[-0.05em] text-balance'>
        Have something hard to build?
      </h2>
      <p className='mx-auto mt-5 max-w-[50ch] text-base leading-7 text-deep-blue-600'>
        I enjoy ambitious technical problems and conversations about what comes
        next.
      </p>
      <a
        href={`mailto:${CONTACT_EMAIL}`}
        className={`${BUTTON_PRIMARY} mt-8 max-w-full break-all`}
      >
        Get in touch <ArrowUpRight size={16} aria-hidden='true' />
      </a>
      <p className='mt-3 break-all text-sm text-deep-blue-600'>
        {CONTACT_EMAIL}
      </p>
    </div>
  </section>
);
