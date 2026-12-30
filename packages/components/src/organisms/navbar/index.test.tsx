import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { NavItem } from '../../primitives/link';
import { Navbar } from './index';

// Route matching belongs to TanStack; the stub only records which option we pass.
const Link = ({
  to,
  children,
  className,
  activeOptions,
}: {
  to: string;
  children?: ReactNode;
  className?: string;
  activeOptions?: { exact: boolean };
}) => (
  <a href={to} data-exact={String(activeOptions?.exact)} className={className}>
    {children}
  </a>
);

const items: NavItem[] = [
  { label: 'Home', to: '/', exact: true },
  { label: 'Blog', to: '/blog' },
];

const render = () =>
  renderToStaticMarkup(
    <Navbar
      Link={Link}
      items={items}
      cta={{ label: 'Get in touch', href: 'mailto:me@bernardoforcillo.com' }}
    />,
  );

describe('Navbar', () => {
  it('renders the CTA as a mailto link without target', () => {
    const html = render();
    expect(html).toContain('href="mailto:me@bernardoforcillo.com"');
    expect(html).toContain('Get in touch');
    expect(html).not.toContain('target="_blank"');
    expect(html).not.toContain('Bernardo Forcillo');
  });

  it('passes exact matching only to items marked exact', () => {
    const html = render();
    expect(html).toContain('href="/" data-exact="true"');
    expect(html).toContain('href="/blog" data-exact="false"');
  });

  it('marks the section that owns the path, and Home only on itself', () => {
    const active = (pathname: string) =>
      renderToStaticMarkup(
        <Navbar
          Link={Link}
          items={items}
          pathname={pathname}
          cta={{ label: 'Get in touch', href: 'mailto:a@b.c' }}
        />,
      ).match(/nav-pill-active[^>]*><\/span><a href="([^"]+)"/g);
    expect(active('/')?.join()).toContain('href="/"');
    expect(active('/blog/security')).toHaveLength(1);
    expect(active('/blog/security')?.join()).toContain('href="/blog"');
    expect(active('/blogroll')).toBeNull();
  });

  it('keeps links labelled when icons are supplied', () => {
    const html = renderToStaticMarkup(
      <Navbar
        Link={Link}
        items={[{ label: 'Projects', to: '/projects', icon: <svg /> }]}
        cta={{ label: 'Get in touch', href: 'mailto:a@b.c', icon: <svg /> }}
      />,
    );
    expect(html).toContain('>Projects<');
    expect(html).toContain('>Get in touch<');
    expect(html).toContain('href="/projects"');
  });
});
