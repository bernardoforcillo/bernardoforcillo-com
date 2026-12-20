import { PageHeader } from '@monorepo/components';
import { ContentRow } from '@monorepo/components';
import { ROW_CLASS } from '@monorepo/components';
import { Link, createFileRoute } from '@tanstack/react-router';
import { BookOpen } from 'lucide-react';
import { useState } from 'react';
import { blogPosts } from '~/content';
import { formatDate } from '~/lib/format-date';
import { buildBreadcrumbJsonLd, pageHead } from '~/lib/seo';

const DESCRIPTION =
  'Thoughts, ideas, and insights about technology and development.';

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
  return (
    <div className='relative'>
      <PageHeader
        icon={<BookOpen className='size-7' />}
        title='Blog'
        description='Ideas and practical explorations in software engineering, infrastructure, and building products.'
      />

      <section
        className='mx-6 mb-8 mt-8 space-y-5 sm:mx-10'
        aria-label='Explore articles'
      >
        <div className='grid gap-4 rounded-2xl border border-deep-blue-200 bg-deep-blue-50 p-4 sm:grid-cols-[1.65fr_1fr] sm:p-5'>
          <label className='grid gap-2 text-sm font-medium'>
            Search articles
            <input
              type='search'
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder='Search titles, topics, or text'
              className='rounded-xl border border-deep-blue-300 bg-white p-3 text-deep-blue-900'
            />
          </label>
          <label className='grid gap-2 text-sm font-medium'>
            Category
            <select
              aria-label='Category'
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className='rounded-xl border border-deep-blue-300 bg-white p-3 text-deep-blue-900'
            >
              <option value=''>All categories</option>
              {categories.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
        </div>
        <output className='text-sm text-deep-blue-700'>
          {results.length} articles
        </output>
        {!query && !category && (
          <section
            aria-label='Reading paths'
            className='grid gap-4 sm:grid-cols-2'
          >
            <div className='rounded-2xl border border-deep-blue-200 bg-white p-6'>
              <h2 className='text-xl font-semibold tracking-tight'>
                From blocks to platforms
              </h2>
              <ol className='mt-5 list-decimal space-y-3 pl-5 text-sm text-azure-radiance-700'>
                <li>
                  <Link
                    to='/blog/$categorySlug/$postSlug'
                    params={{
                      categorySlug: 'engineering',
                      postSlug: 'finding-the-blocks',
                    }}
                  >
                    Finding the blocks
                  </Link>
                </li>
                <li>
                  <Link
                    to='/blog/$categorySlug/$postSlug'
                    params={{
                      categorySlug: 'engineering',
                      postSlug: 'compounding-value-of-contracts',
                    }}
                  >
                    The value of contracts
                  </Link>
                </li>
                <li>
                  <Link
                    to='/blog/$categorySlug/$postSlug'
                    params={{
                      categorySlug: 'engineering',
                      postSlug: 'from-blocks-to-platform',
                    }}
                  >
                    From blocks to platform
                  </Link>
                </li>
              </ol>
            </div>
            <div className='rounded-2xl border border-deep-blue-200 bg-white p-6'>
              <h2 className='text-xl font-semibold tracking-tight'>
                Cyber Resilience Act
              </h2>
              <ol className='mt-5 list-decimal space-y-3 pl-5 text-sm text-azure-radiance-700'>
                <li>
                  <Link
                    to='/blog/$categorySlug/$postSlug'
                    params={{
                      categorySlug: 'compliance',
                      postSlug: 'does-the-cra-apply',
                    }}
                  >
                    Does the CRA apply?
                  </Link>
                </li>
                <li>
                  <Link
                    to='/blog/$categorySlug/$postSlug'
                    params={{
                      categorySlug: 'security',
                      postSlug: 'cra-field-guide',
                    }}
                  >
                    CRA field guide
                  </Link>
                </li>
                <li>
                  <Link
                    to='/blog/$categorySlug/$postSlug'
                    params={{
                      categorySlug: 'security',
                      postSlug: 'generate-cra-sbom',
                    }}
                  >
                    Generate an SBOM
                  </Link>
                </li>
              </ol>
            </div>
          </section>
        )}
      </section>
      <section aria-label='Articles' className='mx-4 sm:mx-6'>
        {results.map((post) => (
          <Link
            key={`${post.categorySlug}-${post.postSlug}`}
            to='/blog/$categorySlug/$postSlug'
            params={{
              categorySlug: post.categorySlug,
              postSlug: post.postSlug,
            }}
            className={ROW_CLASS}
          >
            <ContentRow
              title={post.title}
              description={post.description}
              meta={`${post.categorySlug} · ${formatDate(post.date)}`}
            />
          </Link>
        ))}
      </section>
    </div>
  );
}
