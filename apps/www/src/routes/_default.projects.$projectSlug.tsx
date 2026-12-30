import { Article, BUTTON_SECONDARY } from '@monorepo/components';
import { createFileRoute, notFound } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { findProject } from '~/content';
import { formatDate } from '~/lib/format-date';
import {
  buildBreadcrumbJsonLd,
  buildCreativeWorkJsonLd,
  buildFaqJsonLd,
  extractFaq,
  pageHead,
} from '~/lib/seo';
import { ArticleBody } from '~/templates/content/article-body';
import { ArticleFooter } from '~/templates/content/article-footer';
import { ArticleHeader } from '~/templates/content/article-header';

export const Route = createFileRoute('/_default/projects/$projectSlug')({
  loader: ({ params }) => {
    const project = findProject(params.projectSlug);
    if (!project) {
      throw notFound();
    }
    return { project };
  },
  head: ({ loaderData }) => {
    const project = loaderData?.project;
    if (!project) {
      return {};
    }
    const path = `/projects/${project.projectSlug}`;
    const faq = extractFaq(project.content);
    return pageHead({
      title: project.seoTitle ?? project.title,
      description: project.description,
      path,
      keywords: project.stack,
      jsonLd: [
        buildCreativeWorkJsonLd({
          title: project.title,
          description: project.description,
          path,
          datePublished: project.date,
          dateModified: project.updated,
          keywords: project.stack,
          software: project.software,
          source: project.source,
          repoUrl: project.repoUrl,
        }),
        buildBreadcrumbJsonLd([
          { name: 'Projects', path: '/projects' },
          { name: project.title, path },
        ]),
        ...(faq.length > 0 ? [buildFaqJsonLd(path, faq)] : []),
      ],
    });
  },
  component: ProjectPage,
});

function ProjectPage() {
  const { project } = Route.useLoaderData();

  return (
    <>
      <ArticleHeader
        trail={[
          { name: 'Projects', path: '/projects' },
          { name: project.title, path: `/projects/${project.projectSlug}` },
        ]}
        title={project.title}
        description={project.description}
        date={project.date}
        dateLabel={formatDate(project.date)}
        tags={project.stack}
        actions={
          project.repoUrl || project.demoUrl ? (
            <>
              {project.repoUrl ? (
                <a
                  href={project.repoUrl}
                  target='_blank'
                  rel='noreferrer'
                  className={BUTTON_SECONDARY}
                >
                  Repository <ArrowUpRight size={14} aria-hidden='true' />
                </a>
              ) : null}
              {project.demoUrl ? (
                <a
                  href={project.demoUrl}
                  target='_blank'
                  rel='noreferrer'
                  className={BUTTON_SECONDARY}
                >
                  Live demo <ArrowUpRight size={14} aria-hidden='true' />
                </a>
              ) : null}
            </>
          ) : undefined
        }
      />
      <Article>
        <ArticleBody html={project.html} />
      </Article>
      <ArticleFooter
        title={project.title}
        back={{ to: '/projects', label: 'All projects' }}
      />
    </>
  );
}
