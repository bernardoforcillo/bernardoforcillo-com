import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { contentRedirects } from './redirects';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'content-redirects-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const write = async (file: string, frontmatter: string, eol = '\n') => {
  const path = join(dir, file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(
    path,
    ['---', ...frontmatter.split('\n'), '---', '', 'Body', ''].join(eol),
  );
};

describe('contentRedirects', () => {
  it('maps redirectFrom to the post url', async () => {
    await write(
      'blog/security/new-name.md',
      'title: New\nredirectFrom:\n  - /blog/security/old-name',
      '\r\n',
    );
    await write('notes/a-note.md', 'redirectFrom: [/notes/old-note]');
    await write('projects/a-project.md', 'redirectFrom: [/projects/old]');

    expect(await contentRedirects(dir)).toEqual([
      {
        from: '/blog/security/old-name',
        to: '/blog/security/new-name',
        status: 301,
      },
      { from: '/notes/old-note', to: '/notes/a-note', status: 301 },
      { from: '/projects/old', to: '/projects/a-project', status: 301 },
    ]);
  });

  it('empty when no post declares one', async () => {
    await write('blog/security/plain.md', 'title: Plain');

    expect(await contentRedirects(dir)).toEqual([]);
  });

  it('two posts claiming the same from throws', async () => {
    await write('blog/security/one.md', 'redirectFrom: [/blog/old]');
    await write('blog/security/two.md', 'redirectFrom: [/blog/old]');

    await expect(contentRedirects(dir)).rejects.toThrow(
      /\/blog\/old.*one.*two/,
    );
  });
});
