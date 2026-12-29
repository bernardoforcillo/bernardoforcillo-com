import { FOCUS_RING, PageHeader } from '@monorepo/components';
import { Link, createFileRoute } from '@tanstack/react-router';
import { ArrowUpRight, BookOpen, Search } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { useState } from 'react';
import { blogPosts } from '~/content';
import { CATEGORY_HUBS } from '~/content/hubs';
import { formatDay, groupByMonth } from '~/lib/group-by-month';
import { buildBreadcrumbJsonLd, pageHead } from '~/lib/seo';
import { titleTransition } from '~/lib/title-transition';

const DESCRIPTION =
  'Thoughts, ideas, and insights about technology and development.';

const FIELD_CLASS = `h-12 w-full rounded-2xl border border-deep-blue-400 bg-white text-base text-deep-blue-900 sm:text-sm ${FOCUS_RING}`;

const GUIDES = Object.entries(CATEGORY_HUBS)
  .map(([slug, { heading, lede }]) => ({
    slug,
    heading,
    lede,
    count: blogPosts.filter((post) => post.categorySlug === slug).length,
  }))
  .filter((guide) => guide.count > 0);

export const Route = createFileRoute('/_default/blog/')({
  head: () =>
    pageHead({
      // The document title kept from the Next metadata verbatim, including the
      // trailing full stop that it does not have.
      title: 'Thoughts, ideas, and insights about technology and development',
      ogTitle: 'Blog - Bernardo Forcillo',
      description: DESCRIPTION,
      path: '/blog',
      jsonLd: [buildBreadcrumbJsonLd([{ name: 'Blog', path: '/blog' }])],
    }),
  component: BlogIndexPage,
});

function BlogIndexPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const categories = [
    ...new Set(blogPosts.map((post) => post.categorySlug)),
  ].sort();
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = blogPosts.filter((post) => {
    const searchable = [
      post.title,
      post.description,
      ...post.tags,
      post.content,
    ]
      .join(' ')
      .toLowerCase();
    return (
      (!category || post.categorySlug === category) &&
      terms.every((term) => searchable.includes(term))
    );
  });
  const filtering = Boolean(query.trim() || category);

  return (
    <div className='relative'>
      <PageHeader
        icon={<BookOpen className='size-7' />}
        title='Blog'
        description='Ideas and practical explorations in software engineering, infrastructure, and building products.'
      />

      <section className='mx-6 mt-8 md:mx-10' aria-label='Explore articles'>
        <div className='relative'>
          <Search
            size={17}
            aria-hidden='true'
            className='pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-deep-blue-600'
          />
          <input
            type='search'
            aria-label='Search articles'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder='Search titles, topics, or text'
            className={`${FIELD_CLASS} pl-11 pr-4 placeholder:text-deep-blue-600`}
          />
        </div>
        <MotionConfig reducedMotion='user'>
          <fieldset className='mt-3 flex flex-wrap gap-1'>
            <legend className='sr-only'>Category</legend>
            {['', ...categories].map((slug) => {
              const selected = slug === category;
              return (
                <label
                  key={slug}
                  className={`relative inline-flex min-h-9 cursor-pointer items-center rounded-full px-3.5 text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-azure-radiance-700 ${selected ? 'text-deep-blue-900' : 'text-deep-blue-600 hover:text-deep-blue-900'}`}
                >
                  <input
                    type='radio'
                    name='category'
                    value={slug}
                    checked={selected}
                    onChange={() => setCategory(slug)}
                    className='sr-only'
                  />
                  {selected ? (
                    <motion.span
                      layoutId='blog-category'
                      aria-hidden='true'
                      transition={{
                        type: 'spring',
                        stiffness: 500,
                        damping: 40,
                      }}
                      className='absolute inset-0 rounded-full bg-deep-blue-100'
                    />
                  ) : null}
                  <span className='relative capitalize'>{slug || 'all'}</span>
                </label>
              );
            })}
          </fieldset>
        </MotionConfig>
        <div className='mt-3 flex min-h-6 items-center gap-3 text-sm text-deep-blue-600'>
          <output>
            {results.length} {results.length === 1 ? 'article' : 'articles'}
          </output>
          {filtering ? (
            <button
              type='button'
              onClick={() => {
                setQuery('');
                setCategory('');
              }}
              className={`min-h-6 rounded-sm font-medium text-azure-radiance-700 underline underline-offset-4 ${FOCUS_RING}`}
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </section>

      {filtering ? null : (
        <section aria-labelledby='guides' className='mx-6 mt-10 md:mx-10'>
          <h2 id='guides' className='text-base font-semibold tracking-tight'>
            Guides
          </h2>
          <ul className='mt-2'>
            {GUIDES.map(({ slug, heading, lede, count }) => (
              <li key={slug}>
                <Link
                  to='/blog/$categorySlug'
                  params={{ categorySlug: slug }}
                  className={`group surface-hover flex items-center justify-between gap-6 py-3.5 ${FOCUS_RING}`}
                >
                  <div className='min-w-0'>
                    <h3 className='text-[15px] font-medium tracking-tight'>
                      {heading}
                    </h3>
                    <p className='mt-0.5 text-sm leading-normal text-deep-blue-600'>
                      {lede}
                    </p>
                  </div>
                  <span className='flex shrink-0 items-center gap-2 text-[13px] text-deep-blue-600'>
                    <span>
                      {count}
                      <span className='sr-only sm:not-sr-only'> articles</span>
                    </span>
                    <ArrowUpRight
                      size={15}
                      className='arrow-nudge'
                      aria-hidden='true'
                    />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {results.length > 0 ? (
        <section
          aria-label={filtering ? 'Results' : 'All articles'}
          className='mx-6 mt-12 grid gap-10 md:mx-10'
        >
          {groupByMonth(results).map((month) => (
            <div key={month.key}>
              <h2 className='text-base font-semibold tracking-tight'>
                {month.label}
              </h2>
              <ul className='mt-2'>
                {month.items.map((post) => (
                  <li key={`${post.categorySlug}/${post.postSlug}`}>
                    <Link
                      to='/blog/$categorySlug/$postSlug'
                      params={{
                        categorySlug: post.categorySlug,
                        postSlug: post.postSlug,
                      }}
                      className={`surface-hover flex items-baseline justify-between gap-6 py-2.5 ${FOCUS_RING}`}
                    >
                      <div className='min-w-0'>
                        <h3
                          style={titleTransition(post.postSlug)}
                          className='text-[15px] font-medium leading-snug tracking-tight text-pretty'
                        >
                          {post.title}
                        </h3>
                        {query.trim() ? (
                          <p className='mt-1 line-clamp-2 text-sm leading-normal text-deep-blue-600'>
                            {post.description}
                          </p>
                        ) : null}
                      </div>
                      <p className='flex shrink-0 gap-4 text-[13px] text-deep-blue-600'>
                        <span className='hidden lowercase sm:inline'>
                          {post.categorySlug}
                        </span>
                        <time
                          dateTime={post.date}
                          className='min-w-12 text-right'
                        >
                          {formatDay(post.date)}
                        </time>
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      ) : (
        <p className='mx-6 my-12 text-deep-blue-600 md:mx-10'>
          No articles match. Try fewer words or another category.
        </p>
      )}
    </div>
  );
}
