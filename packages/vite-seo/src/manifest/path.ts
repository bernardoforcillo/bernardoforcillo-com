import { posix } from 'node:path';

export type TrailingSlash = 'never' | 'always' | 'ignore';

/**
 * Port of `NormalizePath` in amaro/addons/site (path.go); the two must agree.
 * Cleans dot segments and repeated slashes, then applies the trailing slash
 * policy. The result always starts with "/", and "/" stays "/".
 */
export function normalizePath(
  p: string,
  trailingSlash: TrailingSlash | '' = 'never',
): string {
  const clean = posix.normalize(`/${p}`).replace(/(?!^)\/$/, '');
  if (clean === '/') return '/';
  if (trailingSlash === 'always') {
    return posix.basename(clean).includes('.') ? clean : `${clean}/`;
  }
  if (trailingSlash === 'ignore' && p.endsWith('/')) return `${clean}/`;
  return clean;
}

/**
 * `normalizePath` for a redirect pattern: a final `*name` matches the rest of
 * the path, so it takes no part in the extension check of "always".
 */
export function normalizePattern(p: string, policy: TrailingSlash): string {
  const i = p.lastIndexOf('/');
  const last = p.slice(i + 1);
  if (i < 0 || !last.startsWith('*')) return normalizePath(p, policy);
  const marker = 'splat.x';
  const out = normalizePath(p.slice(0, i + 1) + marker, policy);
  return out.slice(0, -marker.length) + last;
}

/**
 * Port of `MatchPattern` in amaro/addons/site (path.go). Segments are literals,
 * `:name` (one non-empty segment) or a final `*name` (the non-empty rest).
 * Returns the captured values, or undefined.
 */
export function matchPattern(
  pattern: string,
  path: string,
): Record<string, string> | undefined {
  const segments = pattern.split('/');
  const parts = path.split('/');
  const params: Record<string, string> = {};
  for (const [i, segment] of segments.entries()) {
    if (segment.startsWith('*')) {
      const rest = parts.slice(i).join('/');
      if (!rest) return undefined;
      params[segment.slice(1)] = rest;
      return params;
    }
    const part = parts[i];
    if (part === undefined) return undefined;
    if (segment.startsWith(':')) {
      if (!part) return undefined;
      params[segment.slice(1)] = part;
    } else if (segment !== part) return undefined;
  }
  return segments.length === parts.length ? params : undefined;
}

/** The path itself, then its other trailing slash form. */
export const slashForms = (path: string): string[] =>
  path === '/'
    ? [path]
    : [path, path.endsWith('/') ? path.slice(0, -1) : `${path}/`];

/** The decoded `path` as one under `base`, as "/repo"; undefined outside it. */
export function underBase(path: string, base: string): string | undefined {
  if (path === base) return '/';
  return path.startsWith(`${base}/`) ? path.slice(base.length) : undefined;
}

/**
 * Whether a file name stays inside the build, on every system: no `..`, no
 * absolute path and no drive letter.
 */
export const insideBuild = (file: string): boolean =>
  !/^([\\/]|[a-z]:)/i.test(file) && !file.split(/[\\/]/).includes('..');
