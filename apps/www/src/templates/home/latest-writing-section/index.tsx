import { type LinkComponent, ReadingList } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import type { WritingItem } from '~/content/lib';
import { formatDate } from '~/lib/format-date';
import { titleTransition } from '~/lib/title-transition';

const RouterLink = Link as unknown as LinkComponent;

export const LatestWritingSection = ({
  items,
}: {
  items: readonly WritingItem[];
}) => {
  if (items.length === 0) return null;

  return (
    <ReadingList
      Link={RouterLink}
      label='Latest writing'
      allHref='/blog'
      items={items.map((item) => ({
        to: item.to,
        params: item.params,
        title: item.title,
        description: item.description,
        date: item.date,
        dateLabel: formatDate(item.date),
        titleStyle: titleTransition(Object.values(item.params).at(-1) ?? ''),
        kind: item.kind === 'post' ? 'Post' : 'Note',
      }))}
    />
  );
};
