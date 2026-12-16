import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Breadcrumbs } from '.';

const Link = ({
  to,
  children,
}: {
  to: string;
  children?: ReactNode;
}) => <a href={to}>{children}</a>;

describe('Breadcrumbs', () => {
  it('links ancestors and marks only the current page', () => {
    const html = renderToStaticMarkup(
      <Breadcrumbs
        Link={Link}
        trail={[{ name: 'Projects', path: '/projects' }]}
      />,
    );
    expect(html).toContain('href="/"');
    expect(html).toContain('aria-current="page"');
    expect(html).not.toContain('href="/projects"');
  });
});
