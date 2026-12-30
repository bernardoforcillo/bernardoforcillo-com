import type { ReactNode, Ref } from 'react';

type Props = {
  containerRef?: Ref<HTMLElement>;
  back: ReactNode;
  reply: ReactNode;
};

export const ArticleActions = ({ containerRef, back, reply }: Props) => (
  <aside
    ref={containerRef}
    aria-label='After reading'
    data-analytics-location='article_footer'
    className='px-6 pb-14 md:px-10'
  >
    <div className='mx-auto flex max-w-[calc(68ch+3rem)] flex-col gap-6 rounded-2xl bg-deep-blue-50 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7'>
      <div>
        <p className='font-semibold text-deep-blue-900'>Thoughts on this?</p>
        <p className='mt-1 text-sm text-deep-blue-600'>
          Replies go straight to my inbox.
        </p>
      </div>
      <div className='flex flex-wrap gap-2.5'>
        {back}
        {reply}
      </div>
    </div>
  </aside>
);
