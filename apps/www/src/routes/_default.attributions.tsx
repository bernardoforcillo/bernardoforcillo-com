import { FOCUS_RING, PageHeader } from '@monorepo/components';
import { createFileRoute } from '@tanstack/react-router';
import { ArrowUpRight, Award } from 'lucide-react';
import { SITE_DESCRIPTION, TITLE_ABSOLUTE, pageHead } from '~/lib/seo';

export const Route = createFileRoute('/_default/attributions')({
  // This page declared no metadata title under Next, so it inherited the
  // root layout, whose title.absolute shadows title.default for every
  // descendant without a title of its own. tests/seo-baseline.json records
  // the string Next actually emitted here.
  head: () =>
    pageHead({
      absoluteTitle: TITLE_ABSOLUTE,
      description: SITE_DESCRIPTION,
      path: '/attributions',
    }),
  component: AttributionsPage,
});

function AttributionsPage() {
  return (
    <div className='relative'>
      <PageHeader
        icon={<Award className='size-7' />}
        title='Attributions'
        description='Design references and the tools behind this website.'
      />
      <section
        className='space-y-6 px-6 py-10 sm:px-10'
        aria-labelledby='design-inspiration'
      >
        <h2
          id='design-inspiration'
          className='text-lg font-semibold tracking-tight'
        >
          Design inspiration
        </h2>
        <ul className='space-y-4'>
          <li className='surface-card rounded-2xl p-5'>
            <a
              href='https://www.mirayavandiepen.com/'
              target='_blank'
              rel='noopener noreferrer'
              className={`${FOCUS_RING} inline-flex items-center gap-2 rounded-sm font-semibold text-deep-blue-900 hover:text-azure-radiance-700`}
            >
              Miraya van Diepen <ArrowUpRight size={14} aria-hidden='true' />
            </a>
            <p className='mt-2 text-sm leading-6 text-deep-blue-600'>
              Personal portfolio: the single narrow column, the quiet rows and
              the small animated icons inside the introduction.
            </p>
          </li>
          <li className='surface-card rounded-2xl p-5'>
            <a
              href='https://diepen.ai/en'
              target='_blank'
              rel='noopener noreferrer'
              className={`${FOCUS_RING} inline-flex items-center gap-2 rounded-sm font-semibold text-deep-blue-900 hover:text-azure-radiance-700`}
            >
              diepen.ai <ArrowUpRight size={14} aria-hidden='true' />
            </a>
            <p className='mt-2 text-sm leading-6 text-deep-blue-600'>
              Visual hierarchy, clear typography and restrained interactions.
            </p>
          </li>
        </ul>
        <h2 className='text-lg font-semibold tracking-tight'>Typeface</h2>
        <p className='text-sm leading-6 text-deep-blue-600'>
          The site is set in{' '}
          <a
            className={`${FOCUS_RING} rounded-sm text-azure-radiance-700 underline underline-offset-4`}
            href='https://github.com/github/mona-sans'
            target='_blank'
            rel='noopener noreferrer'
          >
            Mona Sans
          </a>{' '}
          by GitHub, under the SIL Open Font License.
        </p>
        <h2 className='text-lg font-semibold tracking-tight'>Icons</h2>
        <p className='text-sm leading-6 text-deep-blue-600'>
          The animated illustrations on the home page are drawn for this site.
          The interface icons are from{' '}
          <a
            className={`${FOCUS_RING} rounded-sm text-azure-radiance-700 underline underline-offset-4`}
            href='https://lucide.dev/'
            target='_blank'
            rel='noopener noreferrer'
          >
            Lucide
          </a>
          .
        </p>
      </section>
    </div>
  );
}
