type Node = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
};

const element = (
  tagName: string,
  properties: Record<string, unknown>,
  children: Node[] = [],
): Node => ({ type: 'element', tagName, properties, children });

const textOf = (node: Node): string =>
  node.value ?? (node.children ?? []).map(textOf).join('');

const isBlank = (node: Node) => node.type === 'text' && !node.value?.trim();

const icon = (className: string, ...paths: string[]) =>
  element(
    'svg',
    {
      className: [className],
      viewBox: '0 0 24 24',
      width: 16,
      height: 16,
      ariaHidden: 'true',
    },
    paths.map((d) => element('path', { d })),
  );

/** The button only shows, and works, where `ArticleBody` listens to it. */
const copyButton = () =>
  element(
    'button',
    { type: 'button', className: ['code-copy'], ariaLabel: 'Copy code' },
    [
      icon(
        'code-copy-idle',
        'M9 9h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z',
        'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
      ),
      icon('code-copy-done', 'M20 6 9 17l-5-5'),
    ],
  );

/**
 * Wraps what a compiled article needs around its own markup: a table scrolls
 * inside the column, a code block can be copied, and the key takeaways that
 * open an article read as one block.
 */
export const rehypeArticle = () => (tree: Node) => {
  const walk = (node: Node) => {
    node.children = node.children?.map((child) => {
      if (child.tagName === 'table')
        return element(
          'div',
          {
            className: ['table-scroll'],
            role: 'region',
            ariaLabel: 'Table',
            tabIndex: 0,
          },
          [child],
        );
      if (child.tagName === 'pre')
        return element('div', { className: ['code-block'] }, [
          child,
          copyButton(),
        ]);
      walk(child);
      return child;
    });
  };
  walk(tree);

  const blocks = tree.children ?? [];
  const label = blocks.findIndex((node) => !isBlank(node));
  if (label < 0 || blocks[label].tagName !== 'p') return;
  if (textOf(blocks[label]).trim() !== 'Key takeaways') return;
  const list = blocks.findIndex((node, i) => i > label && !isBlank(node));
  if (blocks[list]?.tagName !== 'ul') return;
  blocks.splice(
    label,
    list - label + 1,
    element('div', { className: ['takeaways'] }, [blocks[label], blocks[list]]),
  );
};
