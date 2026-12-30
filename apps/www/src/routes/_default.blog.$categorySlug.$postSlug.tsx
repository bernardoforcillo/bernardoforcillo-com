import { Article, FOCUS_RING } from '@monorepo/components';
import {
  Link,
  createFileRoute,
  notFound,
  useHydrated,
} from '@tanstack/react-router';
import { useMemo } from 'react';
import { findPost } from '~/content';
import { findCategoryHub } from '~/content/hubs';
import { articleSections } from '~/lib/article-outline';
import { formatDate } from '~/lib/format-date';
import { readingMinutes, wordCount } from '~/lib/reading-time';
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  buildDefinedTermSetJsonLd,
  buildFaqJsonLd,
  extractCitations,
  extractDefinedTerms,
  extractFaq,
  isThinPage,
  pageHead,
} from '~/lib/seo';
import {
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  blogOgImagePath,
} from '~/lib/seo/og-image';
import { titleTransition } from '~/lib/title-transition';
import { ArticleBody } from '~/templates/content/article-body';
import { ArticleFooter } from '~/templates/content/article-footer';
import { ArticleHeader } from '~/templates/content/article-header';
import {
  InlineOutline,
  MarginOutline,
} from '~/templates/content/article-outline';
import { NextArticle } from '~/templates/content/next-article';

export const Route = createFileRoute('/_default/blog/$categorySlug/$postSlug')({
  loader: ({ params }) => {
    const post = findPost(params.categorySlug, params.postSlug);
    if (!post) {
      throw notFound();
    }
    return { post };
  },
  head: ({ loaderData }) => {
    const post = loaderData?.post;
    if (!post) {
      return {};
    }
    const path = `/blog/${post.categorySlug}/${post.postSlug}`;
    const faq = extractFaq(post.content);
    const terms =
      post.kind === 'glossary' ? extractDefinedTerms(post.content) : [];
    const hub = findCategoryHub(post.categorySlug);
    return pageHead({
      // The page's <h1> stays the full headline; search results get the
      // shorter title when the post declares one.
      title: post.seoTitle ?? post.title,
      description: post.description,
      path,
      type: 'article',
      publishedTime: post.date,
      modifiedTime: post.updated,
      tags: post.tags,
      keywords: post.tags,
      markdownAlternate: true,
      // Thin posts stay reachable and keep passing links, but out of the index.
      noIndex: isThinPage(path),
      follow: true,
      // Written after the build by scripts/og-images.mjs.
      image: {
        path: blogOgImagePath(post.categorySlug, post.postSlug),
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        alt: post.title,
      },
      jsonLd: [
        buildBlogPostingJsonLd({
          title: post.title,
          description: post.description,
          path,
          datePublished: post.date,
          dateModified: post.updated,
          keywords: post.tags,
          articleSection: post.categorySlug,
          wordCount: wordCount(post.content),
          readingMinutes: readingMinutes(post.content),
          citations: extractCitations(post.content),
          about: post.about,
          mentions: post.mentions,
          image: {
            path: blogOgImagePath(post.categorySlug, post.postSlug),
            width: OG_IMAGE_WIDTH,
            height: OG_IMAGE_HEIGHT,
          },
        }),
        buildBreadcrumbJsonLd([
          { name: 'Blog', path: '/blog' },
          {
            name: hub?.heading ?? post.categorySlug,
            path: `/blog/${post.categorySlug}`,
          },
          { name: post.title, path },
        ]),
        ...(faq.length > 0 ? [buildFaqJsonLd(path, faq)] : []),
        ...(terms.length > 0
          ? [buildDefinedTermSetJsonLd(path, post.title, terms)]
          : []),
      ],
    });
  },
  component: BlogPostPage,
});

function BlogPostPage() {
  const { post } = Route.useLoaderData();
  const hub = findCategoryHub(post.categorySlug);
  const sections = useMemo(() => articleSections(post.html), [post.html]);
  const outlined = sections.length > 2;

  return (
    <>
      <ArticleHeader
        titleStyle={titleTransition(post.postSlug)}
        trail={[
          { name: 'Blog', path: '/blog' },
          {
            name: hub?.heading ?? post.categorySlug,
            path: `/blog/${post.categorySlug}`,
          },
          {
            name: post.title,
            path: `/blog/${post.categorySlug}/${post.postSlug}`,
          },
        ]}
        title={post.title}
        description={post.description}
        date={post.date}
        dateLabel={formatDate(post.date)}
        updated={
          post.updated
            ? { date: post.updated, label: formatDate(post.updated) }
            : undefined
        }
        minutes={readingMinutes(post.content)}
      />
      <div className='relative'>
        {outlined ? <MarginOutline sections={sections} /> : null}
        <Article className='pt-10'>
          {outlined ? <InlineOutline sections={sections} /> : null}
          <ArticleBody html={post.html} />
        </Article>
      </div>
      <div className='grid gap-14 px-6 pb-14 md:px-10'>
        {post.tags.length > 0 ? <Topics tags={post.tags} /> : null}
        <NextArticle post={post} />
      </div>
      <ArticleFooter
        title={post.title}
        back={{ to: '/blog', label: 'All posts' }}
      />
    </>
  );
}

/** Each topic searches the blog for itself. */
const Topics = ({ tags }: { tags: readonly string[] }) => {
  // Links only once the page is live: the prerenderer would follow them, and
  // write a copy of the blog page for every topic.
  const live = useHydrated();
  const pill = 'inline-flex min-h-8 items-center rounded-full px-3 text-sm';
  return (
    <section aria-labelledby='topics'>
      <h2 id='topics' className='text-base font-semibold tracking-tight'>
        Topics
      </h2>
      <ul className='mt-3 flex flex-wrap gap-2'>
        {tags.map((tag) => (
          <li key={tag}>
            {live ? (
              <Link
                to='/blog'
                search={{ q: tag }}
                className={`pressable bg-deep-blue-50 text-deep-blue-700 hover:bg-deep-blue-100 hover:text-deep-blue-900 ${pill} ${FOCUS_RING}`}
              >
                {tag}
              </Link>
            ) : (
              <span className={`bg-deep-blue-50 text-deep-blue-700 ${pill}`}>
                {tag}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};
