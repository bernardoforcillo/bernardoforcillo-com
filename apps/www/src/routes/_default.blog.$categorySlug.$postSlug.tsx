import { Prose } from '@monorepo/components';
import { Article } from '@monorepo/components';
import { Link, createFileRoute, notFound } from '@tanstack/react-router';
import { blogPosts, findPost } from '~/content';
import { findCategoryHub, findGuideOf } from '~/content/hubs';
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
import { ArticleFooter } from '~/templates/content/article-footer';
import { ArticleHeader } from '~/templates/content/article-header';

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
  const hubPath = `/blog/${post.categorySlug}`;
  const guide = findGuideOf(post.categorySlug, post.postSlug);
  const headings = [
    ...post.html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g),
  ];
  const related = blogPosts
    .filter(
      (item) =>
        item.categorySlug === post.categorySlug &&
        item.postSlug !== post.postSlug,
    )
    .slice(0, 3);

  return (
    <>
      <ArticleHeader
        trail={[
          { name: 'Blog', path: '/blog' },
          { name: hub?.heading ?? post.categorySlug, path: hubPath },
          {
            name: post.title,
            path: `/blog/${post.categorySlug}/${post.postSlug}`,
          },
        ]}
        title={post.title}
        description={post.description}
        date={post.date}
        dateLabel={formatDate(post.date)}
        minutes={readingMinutes(post.content)}
        tags={post.tags}
      />
      {headings.length > 2 && (
        <nav
          aria-label='On this page'
          className='mx-auto mb-8 max-w-[760px] px-6 sm:px-10'
        >
          <h2 className='mb-3 text-sm font-semibold'>On this page</h2>
          <ul className='space-y-2 text-sm text-azure-radiance-700'>
            {headings.map((heading) => (
              <li key={heading[1]}>
                <a
                  className='underline underline-offset-4'
                  href={`#${heading[1]}`}
                >
                  {heading[2].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <Article>
        <Prose html={post.html} />
      </Article>
      {related.length > 0 && (
        <section className='mx-auto my-12 max-w-[760px] px-6 sm:px-10'>
          <h2 className='mb-4 text-xl font-semibold'>Related writing</h2>
          <ul className='space-y-4'>
            {related.map((item) => (
              <li key={item.postSlug}>
                <Link
                  className='text-azure-radiance-700 underline underline-offset-4'
                  to='/blog/$categorySlug/$postSlug'
                  params={{
                    categorySlug: item.categorySlug,
                    postSlug: item.postSlug,
                  }}
                >
                  {item.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <ArticleFooter
        title={post.title}
        back={{ to: '/blog', label: 'All posts' }}
        guide={guide ? { path: hubPath, name: guide.guide } : undefined}
      />
    </>
  );
}
