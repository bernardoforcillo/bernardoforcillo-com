import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SectionLabel } from './index';

describe('SectionLabel', () => {
  it('renders the label and leaves the heading level to the page', () => {
    const html = renderToStaticMarkup(<SectionLabel>Practice</SectionLabel>);
    expect(html).toContain('Practice');
    expect(html).not.toMatch(/<h[1-6]/);
  });
});
