import { expect, it } from 'vitest';
import { articleSections } from './article-outline';

it('lists the sections as plain text', () => {
  expect(
    articleSections(
      '<h2 id="a">Audit &#x26; <code>log</code></h2><p>x</p><h3 id="b">No</h3><h2 id="c">C</h2>',
    ),
  ).toEqual([
    { id: 'a', label: 'Audit & log' },
    { id: 'c', label: 'C' },
  ]);
});
