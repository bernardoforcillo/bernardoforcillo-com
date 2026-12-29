import { createFileRoute } from '@tanstack/react-router';
import { notFoundHead } from '~/lib/seo/not-found-head';
import { NotFound } from '~/templates/navigation/not-found';

export const Route = createFileRoute('/_default/404')({
  head: notFoundHead,
  component: NotFoundPage,
});

function NotFoundPage() {
  return <NotFound />;
}
