import { describe, expect, it } from 'vitest';
import { rehypeArticle } from './rehype-article';

const text = (value: string) => ({ type: 'text', value });
const el = (tagName: string, ...children: object[]) => ({
  type: 'element',
  tagName,
  children,
});
const run = (...children: object[]) => {
  const tree = { type: 'root', children };
  rehypeArticle()(tree as Parameters<ReturnType<typeof rehypeArticle>>[0]);
  return tree.children as ReturnType<typeof el>[];
};

describe('rehypeArticle', () => {
  it('wraps tables and code, nested ones too', () => {
    const [table, quote] = run(el('table'), el('blockquote', el('pre')));
    expect(table).toMatchObject({
      properties: { className: ['table-scroll'], tabIndex: 0 },
      children: [{ tagName: 'table' }],
    });
    expect(quote).toMatchObject({
      children: [
        {
          properties: { className: ['code-block'] },
          children: [{ tagName: 'pre' }, { tagName: 'button' }],
        },
      ],
    });
  });

  it('groups the key takeaways that open an article', () => {
    const label = el('p', el('strong', text('Key takeaways')));
    const blocks = run(label, text('\n'), el('ul'), text('\n'), el('p'));
    expect(blocks[0]).toMatchObject({
      properties: { className: ['takeaways'] },
      children: [{ tagName: 'p' }, { tagName: 'ul' }],
    });
    expect(blocks.at(-1)).toMatchObject({ tagName: 'p' });
  });

  it('leaves an article that opens with prose alone', () => {
    const blocks = run(el('p', text('Hello')), el('ul'));
    expect(blocks.map((block) => block.tagName)).toEqual(['p', 'ul']);
  });
});
