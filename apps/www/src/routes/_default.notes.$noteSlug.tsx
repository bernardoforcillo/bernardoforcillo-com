import { Article } from '@monorepo/components';
import { createFileRoute, notFound } from '@tanstack/react-router';
import { findNote } from '~/content';
import { formatDate } from '~/lib/format-date';
import {
  buildBreadcrumbJsonLd,
  buildCreativeWorkJsonLd,
  isThinPage,
  pageHead,
} from '~/lib/seo';
import { titleTransition } from '~/lib/title-transition';
import { ArticleFooter } from '~/templates/content/article-footer';
import { ArticleHeader } from '~/templates/content/article-header';
import { NoteText } from '~/templates/notes/note-entry';

export const Route = createFileRoute('/_default/notes/$noteSlug')({
  loader: ({ params }) => {
    const note = findNote(params.noteSlug);
    if (!note) {
      throw notFound();
    }
    return { note };
  },
  head: ({ loaderData }) => {
    const note = loaderData?.note;
    if (!note) {
      return {};
    }
    const path = `/notes/${note.noteSlug}`;
    return pageHead({
      title: note.title,
      description: note.description,
      path,
      type: 'article',
      publishedTime: note.date,
      // Thin notes stay reachable and keep passing links, but out of the index.
      noIndex: isThinPage(path),
      follow: true,
      jsonLd: [
        buildCreativeWorkJsonLd({
          title: note.title,
          description: note.description,
          path,
          datePublished: note.date,
        }),
        buildBreadcrumbJsonLd([
          { name: 'Notes', path: '/notes' },
          { name: note.title, path },
        ]),
      ],
    });
  },
  component: NotePage,
});

function NotePage() {
  const { note } = Route.useLoaderData();

  return (
    <>
      <ArticleHeader
        titleStyle={titleTransition(note.noteSlug)}
        trail={[
          { name: 'Notes', path: '/notes' },
          { name: note.title, path: `/notes/${note.noteSlug}` },
        ]}
        title={note.title}
        description={note.description}
        date={note.date}
        dateLabel={formatDate(note.date)}
      />
      <Article className='pt-10'>
        <NoteText note={note} />
      </Article>
      <ArticleFooter
        title={note.title}
        back={{ to: '/notes', label: 'All notes' }}
      />
    </>
  );
}
