import { describe, expect, it } from 'vitest';
import { normalizePath } from './path';

describe('normalizePath', () => {
  // Same table as TestNormalizePathTable in amaro/addons/site/path_test.go.
  it.each([
    ['/a/', 'never', '/a'],
    ['/a//b/', 'never', '/a/b'],
    ['/a', 'always', '/a/'],
    ['/', 'never', '/'],
    ['/', 'always', '/'],
    ['/a/../b', 'never', '/b'],
    ['/a.md', 'always', '/a.md'],
    ['/a//b', 'always', '/a/b/'],
    ['', 'never', '/'],
    ['/a/', 'ignore', '/a/'],
    ['/a', 'ignore', '/a'],
    ['/a/', '', '/a'],
    ['/../..', 'never', '/'],
  ])('normalizePath(%j, %j) = %j', (input, policy, want) => {
    expect(normalizePath(input, policy as never)).toBe(want);
  });
});
