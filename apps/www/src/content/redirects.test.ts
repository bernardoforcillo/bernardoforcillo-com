import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { contentRedirects, siteRedirects } from './redirects';

let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'content-redirects-'));
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

const writeRaw = async (file: string, text: string) => {
  const path = join(dir, file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
};

const write = (file: string, frontmatter: string, eol = '\n') =>
  writeRaw(
    file,
    ['---', ...frontmatter.split('\n'), '---', '', 'Body', ''].join(eol),
  );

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

  it('redirectFrom onto an existing post throws naming both', async () => {
    await write('blog/security/a.md', 'redirectFrom: [/blog/security/b]');
    await write('blog/security/b.md', 'title: B');

    await expect(contentRedirects(dir)).rejects.toThrow(
      /"\/blog\/security\/b".*b\.md.*\/blog\/security\/a .*a\.md/,
    );
  });

  it('reads frontmatter after a BOM and closed at end of file', async () => {
    await writeRaw(
      'notes/bom.md',
      '\uFEFF---\nredirectFrom: [/notes/old-bom]\n---\n',
    );
    await writeRaw('notes/eof.md', '---\nredirectFrom: [/notes/old-eof]\n---');

    expect((await contentRedirects(dir)).map((r) => r.from)).toEqual([
      '/notes/old-bom',
      '/notes/old-eof',
    ]);
  });

  it('unreadable frontmatter that declares redirectFrom throws', async () => {
    await writeRaw(
      'notes/open.md',
      '---\nredirectFrom: [/notes/old]\n\nBody\n',
    );

    await expect(contentRedirects(dir)).rejects.toThrow(/open\.md/);
  });

  it('redirectFrom that is not a list of paths throws naming the file', async () => {
    await write('notes/scalar.md', 'redirectFrom: /old');

    await expect(contentRedirects(dir)).rejects.toThrow(
      /scalar\.md: redirectFrom must be a list of paths/,
    );
  });

  it('invalid YAML that declares redirectFrom throws naming the file', async () => {
    await write('notes/bad.md', 'redirectFrom: [/notes/old');

    await expect(contentRedirects(dir)).rejects.toThrow(/bad\.md/);
  });
});

describe('siteRedirects', () => {
  it('sends the home page file name to the root, ahead of the content ones', async () => {
    await write('notes/a-note.md', 'redirectFrom: [/notes/old-note]');

    expect(await siteRedirects(dir)).toEqual([
      { from: '/index.html', to: '/', status: 301 },
      { from: '/notes/old-note', to: '/notes/a-note', status: 301 },
    ]);
  });
});
