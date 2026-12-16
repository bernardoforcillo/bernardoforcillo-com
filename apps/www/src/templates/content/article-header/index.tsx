import { ArticleHeader as SharedArticleHeader } from '@monorepo/components';
import type { LinkComponent } from '@monorepo/components';
import { Link } from '@tanstack/react-router';
import type { ComponentProps } from 'react';

const RouterLink = Link as unknown as LinkComponent;

export const ArticleHeader = (
  props: Omit<ComponentProps<typeof SharedArticleHeader>, 'Link'>,
) => <SharedArticleHeader Link={RouterLink} {...props} />;
