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
