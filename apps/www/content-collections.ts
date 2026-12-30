import { defineCollection, defineConfig } from '@content-collections/core';
import { compileMarkdown } from '@content-collections/markdown';
import rehypeShiki from '@shikijs/rehype';
import rehypeKatex from 'rehype-katex';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import { z } from 'zod';
import { splitBlogPath } from './src/content/lib';
import { rehypeArticle } from './src/content/rehype-article';
import { remarkHeadingIds } from './src/content/remark-heading-ids';
import { remarkTikz } from './src/content/remark-tikz';

// `@content-collections/markdown` does not export its `Options` type, so it is
// recovered from `compileMarkdown`'s signature. The annotation is load-bearing:
// without it the nested plugin array widens to `(Plugin | { theme: string })[][]`
// and is rejected by `Options.rehypePlugins: Pluggable[]`, which needs a tuple.
type MarkdownOptions = NonNullable<Parameters<typeof compileMarkdown>[2]>;

const markdownOptions: MarkdownOptions = {
  // `$…$` and `$$…$$` are LaTeX, typeset by KaTeX; ```tikz blocks are TikZ,
  // rendered to SVG. Both happen at build time: the page ships finished
  // markup and needs only stylesheets, no script.
  remarkPlugins: [remarkGfm, remarkMath, remarkTikz, remarkHeadingIds],
  // Needed for the SVG figures `remarkTikz` emits as HTML. Every file here is
  // authored in this repo and compiled at build time, so raw HTML is trusted
  // input, not user content.
  allowDangerousHtml: true,
  rehypePlugins: [
    rehypeKatex,
    [
      rehypeShiki,
      {
        themes: { light: 'github-light-default', dark: 'github-dark-default' },
      },
    ],
    rehypeArticle,
  ],
};

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be written as YYYY-MM-DD');

const baseSchema = {
  title: z.string().min(1),
  description: z.string().min(1),
  date: isoDate,
  content: z.string(),
  /** Old paths of this page; each gets a 301 to it. See src/content/redirects.ts. */
  redirectFrom: z.array(z.string().startsWith('/')).default([]),
};

/**
 * A thing a post is about or mentions, linked to an authoritative page. `type`
 * is the schema.org type (a law is `Legislation`, so answer engines can tell
 * a regulation from a product); `identifier` is its official reference, such
 * as `Regulation (EU) 2024/2847`.
 */
const entity = z.object({
  name: z.string().min(1),
  url: z.string().url(),
  type: z
    .enum([
      'Thing',
      'Legislation',
      'Organization',
      'CreativeWork',
      'DefinedTerm',
    ])
    .optional(),
  identifier: z.string().min(1).optional(),
});

const posts = defineCollection({
  name: 'posts',
  directory: 'content/blog',
  include: '**/*.md',
  schema: z.object({
    ...baseSchema,
    tags: z.array(z.string()).default([]),
    /** The <title> and social title, when the headline is too long for one. */
    seoTitle: z.string().min(1).max(70).optional(),
    /** Last substantive revision; becomes dateModified and the feed's updated. */
    updated: isoDate.optional(),
    /** The entities the post is about, linked to an authoritative page. */
    about: z.array(entity).default([]),
    /** Entities the post discusses without being about them. */
    mentions: z.array(entity).default([]),
    /**
     * What the page is, beyond an article. A `glossary` defines terms, one per
     * `###` heading (schema.org `DefinedTermSet`).
     */
    kind: z.enum(['article', 'glossary']).default('article'),
  }),
  transform: async (document, context) => {
    const html = await compileMarkdown(context, document, markdownOptions);
    const { categorySlug, postSlug } = splitBlogPath(document._meta.path);
    return { ...document, categorySlug, postSlug, html };
  },
});

const notes = defineCollection({
  name: 'notes',
  directory: 'content/notes',
  include: '*.md',
  schema: z.object(baseSchema),
  transform: async (document, context) => {
    const html = await compileMarkdown(context, document, markdownOptions);
    return { ...document, noteSlug: document._meta.path, html };
  },
});

const projects = defineCollection({
  name: 'projects',
  directory: 'content/projects',
  include: '*.md',
  schema: z.object({
    ...baseSchema,
    stack: z.array(z.string()).default([]),
    repoUrl: z.string().url().optional(),
    demoUrl: z.string().url().optional(),
    /** The <title>, when the project name alone says too little. */
    seoTitle: z.string().min(1).max(70).optional(),
    updated: isoDate.optional(),
    /** A library; turns the page into schema.org SoftwareSourceCode. */
    source: z
      .object({
        language: z.string().min(1),
        version: z.string().min(1),
        license: z.string().url(),
      })
      .optional(),
    /** A program people install; turns the page into schema.org SoftwareApplication. */
    software: z
      .object({
        category: z.string().min(1),
        operatingSystem: z.array(z.string().min(1)).min(1),
        license: z.string().url(),
      })
      .optional(),
  }),
  transform: async (document, context) => {
    const html = await compileMarkdown(context, document, markdownOptions);
    return { ...document, projectSlug: document._meta.path, html };
  },
});

export default defineConfig({
  content: [posts, notes, projects],
});
