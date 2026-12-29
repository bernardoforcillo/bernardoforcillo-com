import {
  FOCUS_RING,
  type LinkComponent,
  PageHeader,
  ReadingList,
} from '@monorepo/components';
import { Link, createFileRoute } from '@tanstack/react-router';
import { ArrowUpRight, BookOpen, ChevronDown, Search } from 'lucide-react';
import { useState } from 'react';
import { blogPosts } from '~/content';
import { CATEGORY_HUBS, findCategoryHub } from '~/content/hubs';
import { formatDate } from '~/lib/format-date';
import { buildBreadcrumbJsonLd, pageHead } from '~/lib/seo';

const DESCRIPTION =
  'Thoughts, ideas, and insights about technology and development.';

const RouterLink = Link as unknown as LinkComponent;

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
        <div className='grid gap-3 sm:grid-cols-[1.65fr_1fr]'>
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
          <div className='relative'>
            <select
              aria-label='Category'
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className={`${FIELD_CLASS} appearance-none pl-4 pr-11`}
            >
              <option value=''>All categories</option>
              {categories.map((slug) => (
                <option key={slug} value={slug}>
                  {findCategoryHub(slug)?.heading ?? slug}
                </option>
              ))}
            </select>
            <ChevronDown
              size={17}
              aria-hidden='true'
              className='pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-deep-blue-600'
            />
          </div>
        </div>
        <div className='mt-3 flex min-h-6 items-center gap-3 px-1 text-sm text-deep-blue-600'>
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
        <ReadingList
          Link={RouterLink}
          label={filtering ? 'Results' : 'All articles'}
          items={results.map((post) => ({
            to: '/blog/$categorySlug/$postSlug',
            params: {
              categorySlug: post.categorySlug,
              postSlug: post.postSlug,
            },
            title: post.title,
            description: post.description,
            date: post.date,
            dateLabel: formatDate(post.date),
            kind: post.categorySlug,
          }))}
        />
      ) : (
        <p className='mx-6 my-12 text-deep-blue-600 md:mx-10'>
          No articles match. Try fewer words or another category.
        </p>
      )}
    </div>
  );
}
