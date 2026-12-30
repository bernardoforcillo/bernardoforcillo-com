import { FOCUS_RING } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import { type Post, blogPosts, findPost } from '~/content';
import { findGuideOf } from '~/content/hubs';
import { ArticleRow, ReadingTime } from '~/templates/blog/article-row';
import { RowList } from '~/templates/home/row-list';

/**
 * Where to go from the end of a post: the next one in its guide, in reading
 * order. The last of a guide, and a post outside of any, get recent ones,
 * from its own category first.
 */
export const NextArticle = ({ post }: { post: Post }) => {
  const { categorySlug, postSlug } = post;
  const guide = findGuideOf(categorySlug, postSlug);
  const order = guide?.groups.flatMap((group) => group.posts) ?? [];
  const position = order.indexOf(postSlug);
  const nextSlug = guide ? order[position + 1] : undefined;
  const next = nextSlug ? findPost(categorySlug, nextSlug) : undefined;
  const others = blogPosts.filter(
    (item) => item.postSlug !== postSlug || item.categorySlug !== categorySlug,
  );
  const recent = [
    ...others.filter((item) => item.categorySlug === categorySlug),
    ...others.filter((item) => item.categorySlug !== categorySlug),
  ].slice(0, 3);

  return (
    <section
      aria-labelledby='next'
      className='border-t border-deep-blue-200 pt-10'
    >
      <div className='flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1'>
        <h2 id='next' className='text-base font-semibold tracking-tight'>
          {next ? 'Next in the guide' : 'More to read'}
        </h2>
        {guide ? (
          <p className='text-[13px] text-deep-blue-600'>
            {position + 1} of {order.length} in{' '}
            <Link
              to='/blog/$categorySlug'
              params={{ categorySlug }}
              className={`rounded-sm underline decoration-deep-blue-300 underline-offset-4 hover:text-deep-blue-900 ${FOCUS_RING}`}
            >
              {guide.heading}
            </Link>
          </p>
        ) : null}
      </div>
      {next ? (
        <Link
          to='/blog/$categorySlug/$postSlug'
          params={{ categorySlug, postSlug: next.postSlug }}
          className={`group mt-5 block rounded-2xl ${FOCUS_RING}`}
        >
          <h3 className='text-[clamp(1.6rem,6.4vw,2.25rem)] font-medium leading-[1.14] tracking-[-0.03em] text-balance transition-colors group-hover:text-azure-radiance-700'>
            {next.title}
          </h3>
          <p className='mt-3 text-base leading-relaxed text-deep-blue-600'>
            {next.description}
          </p>
          <p className='mt-3'>
            <ReadingTime post={next} />
          </p>
        </Link>
      ) : (
        <div className='mt-3'>
          <RowList
            rows={recent.map((item) => ({
              key: item.postSlug,
              content: <ArticleRow post={item} />,
            }))}
          />
        </div>
      )}
    </section>
  );
};
