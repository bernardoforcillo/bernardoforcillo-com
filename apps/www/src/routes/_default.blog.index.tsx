import { FOCUS_RING, PageHeader } from '@monorepo/components';
import { Link, createFileRoute, useHydrated } from '@tanstack/react-router';
import { BookOpen, Search } from 'lucide-react';
import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { NuqsAdapter } from 'nuqs/adapters/tanstack-router';
import { useEffect, useRef } from 'react';
import { type Post, blogPosts } from '~/content';
import { CATEGORY_HUBS } from '~/content/hubs';
import { useSearchTracking } from '~/features/analytics/use-search-tracking';
import {
  searchArticles,
  searchSnippet,
  searchTerms,
  splitAtTerms,
} from '~/lib/article-search';
import { formatDay, groupByDay } from '~/lib/group-by-day';
import { buildBreadcrumbJsonLd, pageHead } from '~/lib/seo';
import { titleTransition } from '~/lib/title-transition';
import { ArticleRow, ReadingTime } from '~/templates/blog/article-row';
import { GuideOutline } from '~/templates/blog/guide-outline';
import { RowList } from '~/templates/home/row-list';
import { MarginNote } from '~/templates/ui/margin-note';
import { PillRadios } from '~/templates/ui/pill-radios';

const DESCRIPTION =
  'Thoughts, ideas, and insights about technology and development.';

const categorySlugs = [
  ...new Set(blogPosts.map((post) => post.categorySlug)),
].sort();

const CATEGORIES = [
  { value: '', label: 'All' },
  ...categorySlugs.map((slug) => ({
    value: slug,
    label: slug.charAt(0).toUpperCase() + slug.slice(1),
  })),
];

const GUIDES = Object.entries(CATEGORY_HUBS).filter(([slug]) =>
  categorySlugs.includes(slug),
);

const FILTERS = {
  q: parseAsString.withDefault(''),
  category: parseAsStringLiteral(categorySlugs),
};

const newest = blogPosts[0];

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
  return (
    <NuqsAdapter>
      <BlogIndex />
    </NuqsAdapter>
  );
}

const BlogIndex = () => {
  // The search lives in the address, so it can be shared and survives Back.
  const [filters, setFilters] = useQueryStates(FILTERS);
  // The prerendered page knows no search: read it once React has taken over.
  const hydrated = useHydrated();
  const query = hydrated ? filters.q : '';
  const category = (hydrated && filters.category) || '';
  const search = useRef<HTMLInputElement>(null);

  // Words typed on the prerendered page, before React took over, only show in
  // the field: search for them once.
  useEffect(() => {
    const early = search.current?.value;
    if (early) setFilters({ q: early });
  }, [setFilters]);

  const terms = searchTerms(query);
  const searching = terms.length > 0;
  const results = searchArticles(blogPosts, terms).filter(
    (post) => !category || post.categorySlug === category,
  );
  useSearchTracking({ query, category, results: results.length });

  return (
    <>
      <PageHeader
        icon={<BookOpen className='size-7' />}
        title='Blog'
        description='Ideas and practical explorations in software engineering, infrastructure, and building products.'
      >
        <div className='relative'>
          <Search
            size={17}
            aria-hidden='true'
            className='pointer-events-none absolute left-4.5 top-1/2 -translate-y-1/2 text-deep-blue-600'
          />
          <input
            ref={search}
            type='search'
            aria-label='Search articles'
            value={query}
            onChange={(event) => setFilters({ q: event.target.value })}
            placeholder='Search titles, topics, or text'
            className={`h-12 w-full rounded-full bg-deep-blue-100 pl-11.5 pr-5 text-base text-deep-blue-900 placeholder:text-deep-blue-600 ${FOCUS_RING}`}
          />
        </div>
      </PageHeader>

      <div className='grid gap-20 px-6 pt-12 pb-20 md:px-10'>
        {searching ? null : (
          <>
            {newest ? <NewestArticle post={newest} /> : null}
            <section aria-labelledby='guides'>
              <h2
                id='guides'
                className='text-base font-semibold tracking-tight'
              >
                Guides
              </h2>
              <div className='mt-2 divide-y divide-deep-blue-200'>
                {GUIDES.map(([slug, hub]) => (
                  <GuideOutline key={slug} slug={slug} hub={hub} />
                ))}
              </div>
            </section>
          </>
        )}

        <section aria-labelledby='articles'>
          <div className='flex flex-wrap items-center justify-between gap-x-6 gap-y-3'>
            <h2
              id='articles'
              className='text-base font-semibold tracking-tight'
            >
              {searching ? 'Results' : 'All articles'}
            </h2>
            <PillRadios
              legend='Category'
              options={CATEGORIES}
              value={category}
              onChange={(value) => setFilters({ category: value || null })}
              className='-ml-2.5 sm:-mr-3.5 sm:ml-0'
            />
          </div>
          <div className='mt-1 flex min-h-6 items-center gap-3 text-sm text-deep-blue-600'>
            <output>
              {results.length} {results.length === 1 ? 'article' : 'articles'}
            </output>
            {searching || category ? (
              <button
                type='button'
                onClick={() => setFilters(null)}
                className={`min-h-6 rounded-sm font-medium text-azure-radiance-700 underline underline-offset-4 ${FOCUS_RING}`}
              >
                Clear filters
              </button>
            ) : null}
          </div>

          {results.length === 0 ? (
            <p className='mt-8 text-deep-blue-600'>
              No articles match. Try fewer words or another category.
            </p>
          ) : searching ? (
            <div className='mt-4'>
              <RowList
                rows={results.map((post) => ({
                  key: post._meta.path,
                  content: (
                    <ArticleRow
                      post={post}
                      title={<Marked text={post.title} terms={terms} />}
                      description={
                        <Marked
                          text={searchSnippet(post, terms)}
                          terms={terms}
                        />
                      }
                    />
                  ),
                }))}
              />
            </div>
          ) : (
            <div className='mt-8 grid gap-9'>
              {groupByDay(results).map((day) => (
                <div key={day.date} className='relative'>
                  <MarginNote className='mb-1 lg:mb-0 lg:py-3'>
                    <h3>
                      <time dateTime={day.date}>{formatDay(day.date)}</time>
                    </h3>
                  </MarginNote>
                  <RowList
                    rows={day.items.map((post) => ({
                      key: post._meta.path,
                      content: (
                        <ArticleRow post={post} morph={post !== newest} />
                      ),
                    }))}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
};

const NewestArticle = ({ post }: { post: Post }) => (
  <section aria-label='Newest article'>
    <Link
      to='/blog/$categorySlug/$postSlug'
      params={{ categorySlug: post.categorySlug, postSlug: post.postSlug }}
      className={`group block rounded-2xl ${FOCUS_RING}`}
    >
      <p className='flex justify-between text-[13px] text-deep-blue-600'>
        <span>
          Newest, <time dateTime={post.date}>{formatDay(post.date)}</time>
        </span>
        <ReadingTime post={post} />
      </p>
      <h2
        style={titleTransition(post.postSlug)}
        className='mt-3 text-[clamp(1.6rem,6.4vw,2.25rem)] font-medium leading-[1.14] tracking-[-0.03em] text-balance transition-colors group-hover:text-azure-radiance-700'
      >
        {post.title}
      </h2>
      <p className='mt-3 max-w-xl text-base leading-relaxed text-deep-blue-600'>
        {post.description}
      </p>
    </Link>
  </section>
);

const Marked = ({
  text,
  terms,
}: {
  text: string;
  terms: readonly string[];
}) =>
  splitAtTerms(text, terms).map((part, index) =>
    index % 2 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: parts have no identity.
      <mark key={index} className='search-mark'>
        {part}
      </mark>
    ) : (
      part
    ),
  );
