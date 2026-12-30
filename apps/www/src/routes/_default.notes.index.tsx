import { PageHeader } from '@monorepo/components';
import { createFileRoute } from '@tanstack/react-router';
import { StickyNote } from 'lucide-react';
import { notes } from '~/content';
import { buildBreadcrumbJsonLd, pageHead } from '~/lib/seo';
import { NoteEntry } from '~/templates/notes/note-entry';

const DESCRIPTION = 'Quick thoughts, snippets, and personal observations';

export const Route = createFileRoute('/_default/notes/')({
  head: () =>
    pageHead({
      title: 'Notes',
      description: DESCRIPTION,
      path: '/notes',
      jsonLd: [buildBreadcrumbJsonLd([{ name: 'Notes', path: '/notes' }])],
    }),
  component: NotesIndexPage,
});

function NotesIndexPage() {
  return (
    <div className='relative'>
      <PageHeader
        icon={<StickyNote className='size-7' />}
        title='Notes'
        description='Short observations, snippets, and ideas from my work and learning.'
      />

      <div className='grid gap-20 px-6 pt-12 pb-20 md:px-10'>
        {notes.map((note) => (
          <NoteEntry key={note.noteSlug} note={note} />
        ))}
      </div>
    </div>
  );
}
