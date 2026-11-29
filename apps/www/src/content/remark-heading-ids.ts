import { createSlugger } from './slug';

type MdNode = {
  type: string;
  depth?: number;
  value?: string;
  children?: MdNode[];
  data?: { hProperties?: Record<string, unknown> };
};

const textOf = (node: MdNode): string =>
  node.value ?? (node.children ?? []).map(textOf).join('');

/**
 * Gives every `##` to `####` heading an `id`, so sections and glossary terms
 * can be linked to (`/blog/…#support-period`) and cited by answer engines.
 * Ids come from `slugify`, the same function the structured data uses.
 */
export const remarkHeadingIds = () => (tree: MdNode) => {
  const slug = createSlugger();
  const walk = (node: MdNode) => {
    if (
      node.type === 'heading' &&
      (node.depth ?? 0) >= 2 &&
      (node.depth ?? 0) <= 4
    ) {
      node.data = node.data ?? {};
      node.data.hProperties = {
        ...node.data.hProperties,
        id: slug(textOf(node)),
      };
    }
    for (const child of node.children ?? []) {
      walk(child);
    }
  };
  walk(tree);
};
