import { PageHeader } from '@monorepo/components';
import { ContentRow } from '@monorepo/components';
import { ROW_CLASS } from '@monorepo/components';
import { Link, createFileRoute } from '@tanstack/react-router';
import { BookOpen } from 'lucide-react';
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
  return (
    <div className='relative'>
      <PageHeader
        icon={<BookOpen className='size-7' />}
        title='Blog'
        description='Ideas and practical explorations in software engineering, infrastructure, and building products.'
      />

      <section>
        {blogPosts.map((post) => (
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
