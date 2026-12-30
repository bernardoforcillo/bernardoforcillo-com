import { BUTTON_PRIMARY } from '@monorepo/components';
import { ArrowUpRight } from 'lucide-react';
import { CONTACT_EMAIL } from '~/lib/seo';
import { CopyEmail } from '~/templates/home/copy-email';

export const ClosingCtaSection = () => (
  <section
    data-analytics-location='home_cta'
    className='mx-6 mt-10 py-10 sm:mx-10'
  >
    <div className='mx-auto max-w-[740px] text-center'>
      <h2 className='text-[clamp(1.6rem,6.4vw,2.25rem)] font-medium leading-[1.14] tracking-[-0.03em] text-balance'>
        Let’s work together.
      </h2>
      <p className='mx-auto mt-3 max-w-[42ch] text-base leading-relaxed text-deep-blue-600'>
        I enjoy ambitious technical problems and conversations about what comes
        next.
      </p>
      <a
        href={`mailto:${CONTACT_EMAIL}`}
        className={`${BUTTON_PRIMARY} mt-6 max-w-full break-all`}
      >
        Get in touch{' '}
        <ArrowUpRight size={16} className='arrow-nudge' aria-hidden='true' />
      </a>
      <div className='mt-2'>
        <CopyEmail />
      </div>
    </div>
  </section>
);
