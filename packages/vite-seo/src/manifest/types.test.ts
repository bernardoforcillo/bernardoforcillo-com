import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020';
import { describe, expect, it } from 'vitest';
import type { SiteManifest } from '../index';

const schema = JSON.parse(
  readFileSync(
    new URL('../../schema/site-manifest.v2.schema.json', import.meta.url),
    'utf8',
  ),
);

// `format` is an annotation here: ajv has no built-in "date-time" and strict
// mode would refuse to compile the schema.
const validate = new Ajv2020({ validateFormats: false }).compile(schema);

const manifest: SiteManifest = {
  $schema: schema.$id,
  version: 2,
  origin: 'https://example.com',
  trailingSlash: 'never',
  aliasHosts: ['www.example.com'],
  generatedAt: '2026-12-26T10:00:00Z',
  routes: [
    {
      path: '/',
      file: 'index.html',
      kind: 'static',
      index: true,
      canonical: '/',
      lastmod: '2026-12-26',
      alternates: [{ path: '/index.md', type: 'text/markdown' }],
      headers: { 'cache-control': 'public, max-age=0' },
    },
    {
      path: '/posts/:slug',
      file: '_shell.html',
      kind: 'dynamic',
      index: false,
      head: {
        meta: [{ name: 'description', content: 'A post' }],
        links: [{ rel: 'canonical', href: 'https://example.com/posts' }],
        scripts: [{ type: 'application/ld+json', children: '{}' }],
      },
    },
  ],
  redirects: [{ from: '/blog/*rest', to: '/posts/*rest', status: 308 }],
  notFound: '404.html',
};

describe('site manifest v2 schema', () => {
  it('schema: example manifest validates', () => {
    validate(manifest);
    expect(validate.errors).toBeNull();
  });

  it('accepts a manifest with only the required fields', () => {
    const minimal: SiteManifest = {
      version: 2,
      origin: 'https://example.com',
      generatedAt: '2026-12-26T10:00:00Z',
      routes: [],
    };
    expect(validate(minimal)).toBe(true);
  });

  it.each([
    ['the manifest', { ...manifest, extra: true }],
    ['a route', { ...manifest, routes: [{ ...manifest.routes[0], extra: 1 }] }],
    [
      'a head',
      {
        ...manifest,
        routes: [{ ...manifest.routes[1], head: { cache: false } }],
      },
    ],
  ])('rejects an unknown property on %s', (_, value) => {
    expect(validate(value)).toBe(false);
    expect(validate.errors?.[0]?.keyword).toBe('additionalProperties');
  });

  it('requires the route index and the alternate type', () => {
    const route = { path: '/', file: 'index.html', kind: 'static' };
    expect(validate({ ...manifest, routes: [route] })).toBe(false);
    expect(
      validate({
        ...manifest,
        routes: [{ ...route, index: true, alternates: [{ path: '/a.md' }] }],
      }),
    ).toBe(false);
  });
});
