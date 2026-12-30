import { FOCUS_RING } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { postsByCategory } from '~/content';
import type { CategoryHub } from '~/content/hubs';
import { groupPosts } from '~/content/lib';
import { ReadingTime } from '~/templates/blog/article-row';

type Props = { slug: string; hub: CategoryHub };

/**
 * A guide that opens in place into its articles, numbered in the order to read
 * them. A plain <details>: it works before the page is live.
 */
export const GuideOutline = ({ slug, hub }: Props) => {
  const posts = postsByCategory(slug);
  // What no group lists is in the category, not in the guide.
  const groups = groupPosts(hub.groups, posts, hub.rest).slice(
    0,
    hub.groups.length,
  );
  const total = groups.reduce((sum, group) => sum + group.posts.length, 0);
  let position = 0;

  return (
    <details className='guide'>
      <summary
        className={`flex cursor-pointer items-start justify-between gap-6 rounded-2xl py-5 ${FOCUS_RING}`}
      >
        <div className='min-w-0'>
          <h3 className='text-[clamp(1.25rem,5vw,1.5rem)] font-medium leading-tight tracking-[-0.022em]'>
            {hub.heading}
          </h3>
          <p className='mt-1.5 max-w-lg text-[15px] leading-normal text-deep-blue-600'>
            {hub.lede}
          </p>
        </div>
        <span className='mt-1.5 flex shrink-0 items-center gap-3 text-[13px] text-deep-blue-600'>
          <span>
            {total}
            <span className='sr-only sm:not-sr-only'> articles</span>
          </span>
          <svg viewBox='0 0 12 12' aria-hidden='true' className='guide-mark'>
            <path d='M1 6h10' />
            <path d='M6 1v10' className='guide-bar' />
          </svg>
        </span>
      </summary>
      <div className='grid gap-7 pt-2 pb-8'>
        {groups.map((group) => {
          const start = position + 1;
          position += group.posts.length;
          return (
            <section key={group.label}>
              <h4 className='text-[15px] font-semibold tracking-tight'>
                {group.label}
              </h4>
              <p className='text-sm leading-normal text-deep-blue-600'>
                {group.description}
              </p>
              <ol start={start} className='mt-2'>
                {group.posts.map((post, index) => (
                  <li key={post.postSlug}>
                    <Link
                      to='/blog/$categorySlug/$postSlug'
                      params={{ categorySlug: slug, postSlug: post.postSlug }}
                      // The title is also in the list of all articles: it
                      // would fly in from there.
                      viewTransition={false}
                      className={`surface-hover flex items-baseline gap-3 py-2 ${FOCUS_RING}`}
                    >
                      <span
                        aria-hidden='true'
                        className='w-5 shrink-0 text-[13px] text-deep-blue-600'
                      >
                        {start + index}
                      </span>
                      <span className='min-w-0 grow text-[15px] font-medium leading-snug tracking-tight text-pretty'>
                        {post.title}
                      </span>
                      <ReadingTime post={post} />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
        <Link
          to='/blog/$categorySlug'
          params={{ categorySlug: slug }}
          className={`w-fit rounded-sm text-[15px] font-medium text-azure-radiance-700 underline underline-offset-4 ${FOCUS_RING}`}
        >
          Read the introduction to this guide
        </Link>
      </div>
    </details>
  );
};
