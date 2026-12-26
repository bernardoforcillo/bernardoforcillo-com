import {
  ContentRow,
  PageHeader,
  Prose,
  ROW_CLASS,
  SectionLabel,
} from '@monorepo/components';
import { Link, createFileRoute, notFound } from '@tanstack/react-router';
import { BookOpen } from 'lucide-react';
import { postsByCategory } from '~/content';
import { findCategoryHub } from '~/content/hubs';
import { type PostSummary, groupPosts, toPostSummary } from '~/content/lib';
import { formatDate } from '~/lib/format-date';
import {
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  isThinPage,
  pageHead,
} from '~/lib/seo';

const postPath = (post: PostSummary) =>
  `/blog/${post.categorySlug}/${post.postSlug}`;

export const Route = createFileRoute('/_default/blog/$categorySlug/')({
  loader: ({ params }) => {
    const posts = postsByCategory(params.categorySlug).map(toPostSummary);
    if (posts.length === 0) {
      throw notFound();
    }
    // Only summaries leave the loader: its return value is serialised into
    // the page, and whole posts (html + markdown) made each hub ~900 KB.
    const hub = findCategoryHub(params.categorySlug);
    const groups = hub
      ? groupPosts(hub.groups, posts, hub.rest)
      : [{ label: '', description: '', posts }];
    return { categorySlug: params.categorySlug, groups };
  },
  head: ({ loaderData }) => {
    // loaderData is optional in the head context: it is undefined while the
    // route is pending and after an error.
    const categorySlug = loaderData?.categorySlug;
    if (!categorySlug) {
      return {};
    }
    const path = `/blog/${categorySlug}`;
    const hub = findCategoryHub(categorySlug);
    const title = hub?.title ?? `${categorySlug} blog posts`;
    const description =
      hub?.description ?? `Articles in the ${categorySlug} category.`;
    const listed = loaderData.groups
      .flatMap((group) => group.posts)
      .filter((post) => !isThinPage(postPath(post)));
    return pageHead({
      title,
      description,
      path,
      jsonLd: [
        buildBreadcrumbJsonLd([
          { name: 'Blog', path: '/blog' },
          { name: hub?.heading ?? categorySlug, path },
        ]),
        buildCollectionPageJsonLd({
          name: title,
          description,
          path,
          items: listed.map((post) => ({
            name: post.title,
            path: postPath(post),
          })),
        }),
      ],
    });
  },
  component: BlogCategoryPage,
});

function BlogCategoryPage() {
  const { categorySlug, groups } = Route.useLoaderData();
  const hub = findCategoryHub(categorySlug);

  return (
    <div className='relative'>
      <PageHeader
        icon={<BookOpen className='size-7' />}
        title={hub?.heading ?? categorySlug}
        description={hub?.lede ?? `Posts inside ${categorySlug}.`}
      />

      {hub ? (
        <section
          aria-label='Introduction'
          className='mx-auto max-w-[68ch] px-6 md:px-0'
        >
          <Prose
            html={hub.intro.map((paragraph) => `<p>${paragraph}</p>`).join('')}
          />
        </section>
      ) : null}

      {groups.map((group) => (
        <section
          key={group.label || 'posts'}
          aria-label={group.label || undefined}
        >
          {group.label ? (
            <>
              <SectionLabel>
                <h2>{group.label}</h2>
              </SectionLabel>
              <p className='-mt-4 px-6 pb-2 text-[15px] leading-7 text-deep-blue-600 md:px-10'>
                {group.description}
              </p>
            </>
          ) : null}
          {group.posts.map((post) => (
            <Link
              key={post.postSlug}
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
                meta={formatDate(post.date)}
                headingLevel={group.label ? 3 : 2}
              />
            </Link>
          ))}
        </section>
      ))}
    </div>
  );
}
