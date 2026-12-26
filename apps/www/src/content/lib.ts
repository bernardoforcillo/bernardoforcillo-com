export type DatedEntry = { date: string };

export const byDateDesc = <T extends DatedEntry>(a: T, b: T) =>
  new Date(b.date).getTime() - new Date(a.date).getTime();

export type CategorizedEntry = { categorySlug: string };

export const countByCategory = <T extends CategorizedEntry>(
  entries: readonly T[],
) => {
  const byCategory = new Map<string, number>();
  for (const entry of entries) {
    byCategory.set(
      entry.categorySlug,
      (byCategory.get(entry.categorySlug) ?? 0) + 1,
    );
  }
  return [...byCategory.entries()]
    .map(([categorySlug, count]) => ({ categorySlug, count }))
    .sort((a, b) => a.categorySlug.localeCompare(b.categorySlug));
};

/**
 * Content Collections sets `_meta.path` to the path inside the collection
 * directory with the extension removed: `engineering/hello-world`.
 *
 * It builds that value with the host OS separator, so on Windows the same
 * document arrives as `engineering\hello-world`. Normalising here is what
 * keeps the derived slugs — and therefore every `/blog/:category/:post` URL —
 * identical on every machine that builds the site.
 */
export const splitBlogPath = (metaPath: string) => {
  const [categorySlug = '', postSlug = ''] = metaPath
    .replaceAll('\\', '/')
    .split('/');
  return { categorySlug, postSlug };
};

export type WritingItem = {
  kind: 'post' | 'note';
  title: string;
  description: string;
  date: string;
  to: string;
  params: Record<string, string>;
};

export const mergeLatest = (
  posts: readonly {
    title: string;
    description: string;
    date: string;
    categorySlug: string;
    postSlug: string;
  }[],
  notes: readonly {
    title: string;
    description: string;
    date: string;
    noteSlug: string;
  }[],
  limit: number,
): WritingItem[] =>
  [
    ...posts.map(
      (p): WritingItem => ({
        kind: 'post',
        title: p.title,
        description: p.description,
        date: p.date,
        to: '/blog/$categorySlug/$postSlug',
        params: { categorySlug: p.categorySlug, postSlug: p.postSlug },
      }),
    ),
    ...notes.map(
      (n): WritingItem => ({
        kind: 'note',
        title: n.title,
        description: n.description,
        date: n.date,
        to: '/notes/$noteSlug',
        params: { noteSlug: n.noteSlug },
      }),
    ),
  ]
    .sort(byDateDesc)
    .slice(0, limit);

/**
 * What a list row renders, and nothing else. A loader's return value is
 * serialised into the page for hydration, so returning whole posts (compiled
 * `html` plus raw `content`) shipped every article twice inside each list page.
 */
export type PostSummary = {
  title: string;
  description: string;
  date: string;
  updated?: string;
  categorySlug: string;
  postSlug: string;
};

export const toPostSummary = (post: PostSummary): PostSummary => ({
  title: post.title,
  description: post.description,
  date: post.date,
  ...(post.updated ? { updated: post.updated } : {}),
  categorySlug: post.categorySlug,
  postSlug: post.postSlug,
});

export type PostGroupDefinition = {
  /** Section heading, e.g. "Start here". */
  label: string;
  /** One line under the heading: what this group is for. */
  description: string;
  /** Post slugs in reading order. */
  posts: readonly string[];
};

export type PostGroup<T> = {
  label: string;
  description: string;
  posts: T[];
};

/**
 * Orders a category's posts into the groups its hub declares. A slug the
 * category does not contain, or one listed twice, throws: the build fails
 * rather than shipping a hub that silently drops a post. Posts no group names
 * land in a trailing `rest` group, so a new post is never orphaned.
 */
export const groupPosts = <T extends { postSlug: string }>(
  definitions: readonly PostGroupDefinition[],
  posts: readonly T[],
  rest: { label: string; description: string },
): PostGroup<T>[] => {
  const bySlug = new Map(posts.map((post) => [post.postSlug, post]));
  const placed = new Set<string>();
  const groups = definitions.map((definition) => ({
    label: definition.label,
    description: definition.description,
    posts: definition.posts.map((slug) => {
      const post = bySlug.get(slug);
      if (!post)
        throw new Error(`hub group "${definition.label}": no post "${slug}"`);
      if (placed.has(slug))
        throw new Error(`hub: post "${slug}" is listed twice`);
      placed.add(slug);
      return post;
    }),
  }));
  const remaining = posts.filter((post) => !placed.has(post.postSlug));
  return remaining.length > 0
    ? [...groups, { ...rest, posts: remaining }]
    : groups;
};
