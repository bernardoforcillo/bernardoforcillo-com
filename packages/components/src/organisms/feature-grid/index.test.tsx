import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FeatureGrid } from '.';

const Link = ({ to, children }: { to: string; children?: ReactNode }) => (
  <a href={to}>{children}</a>
);

describe('FeatureGrid', () => {
  it('links each project and the full collection', () => {
    const html = renderToStaticMarkup(
      <FeatureGrid
        Link={Link}
        title='Selected work'
        allHref='/projects'
        allLabel='all projects'
        items={[
          {
            href: '/projects/example',
            key: 'example',
            title: 'Example',
            description: 'A project.',
            metadata: ['go', '2026'],
          },
        ]}
      />,
    );
    expect(html).toContain('href="/projects/example"');
    expect(html).toContain('href="/projects"');
    expect(html).toContain('A project.');
  });
});
