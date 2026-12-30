import { describe, expect, it } from 'vitest';
import { mainContent, parseDocument } from './main';
import {
  elementsToMarkdown,
  htmlToMarkdown,
  markdownDocument,
  splitFrontmatter,
} from './markdown';

const base = { url: 'https://x.it/blog/' };

describe('htmlToMarkdown', () => {
  it('takes content from main, dropping nav/footer/script/style', () => {
    const { markdown } = htmlToMarkdown(
      '<body><nav>NAV</nav><header>HEAD</header><main><p>keep</p><script>S</script><style>.a{}</style></main><footer>FOOT</footer></body>',
      base,
    );
    expect(markdown).toBe('keep');
  });
  it('drops nav/footer/aside/svg/template/noscript inside the chosen container', () => {
    const { markdown } = htmlToMarkdown(
      '<main><p>a</p><aside>SIDE</aside><svg><title>SVG</title></svg><template>TPL</template><noscript>NOS</noscript><footer>F</footer></main>',
      base,
    );
    expect(markdown).toBe('a');
  });
  it('falls back to article, then body', () => {
    expect(
      htmlToMarkdown(
        '<body><nav>N</nav><article><p>art</p></article><p>other</p></body>',
        base,
      ).markdown,
    ).toBe('art');
    expect(
      htmlToMarkdown(
        '<body><nav>N</nav><p>body text</p><footer>F</footer></body>',
        base,
      ).markdown,
    ).toBe('body text');
  });
  it('renders headings h1..h6 as atx', () => {
    const { markdown } = htmlToMarkdown(
      '<main><h1>a</h1><h2>b</h2><h3>c</h3><h4>d</h4><h5>e</h5><h6>f</h6></main>',
      base,
    );
    expect(markdown).toBe(
      '# a\n\n## b\n\n### c\n\n#### d\n\n##### e\n\n###### f',
    );
  });
  it('renders nested lists with - markers', () => {
    const { markdown } = htmlToMarkdown(
      '<main><ul><li>one<ul><li>nested</li></ul></li><li>two</li></ul></main>',
      base,
    );
    expect(markdown).toMatch(/^-\s+one\n\s+-\s+nested\n-\s+two$/);
  });
  it('renders tables as GFM tables', () => {
    const { markdown } = htmlToMarkdown(
      '<main><table><thead><tr><th>Name</th><th>Value</th></tr></thead><tbody><tr><td>a</td><td>1</td></tr></tbody></table></main>',
      base,
    );
    expect(markdown).toBe('| Name | Value |\n| --- | --- |\n| a | 1 |');
  });
  it('keeps < and & in fenced code blocks', () => {
    const { markdown } = htmlToMarkdown(
      '<main><pre><code>if (a &lt; b &amp;&amp; c) {}</code></pre></main>',
      base,
    );
    expect(markdown).toBe('```\nif (a < b && c) {}\n```');
  });
  it('makes links absolute against site and route', () => {
    const withSite = { ...base, siteUrl: 'https://x.it' };
    expect(
      htmlToMarkdown('<main><a href="/x">t</a></main>', withSite).markdown,
    ).toBe('[t](https://x.it/x)');
    expect(
      htmlToMarkdown('<main><a href="/x">t</a></main>', base).markdown,
    ).toBe('[t](/x)');
    expect(
      htmlToMarkdown('<main><a href="../y">t</a></main>', withSite).markdown,
    ).toBe('[t](https://x.it/y)');
    expect(
      htmlToMarkdown('<main><a href="z">t</a></main>', base).markdown,
    ).toBe('[t](https://x.it/blog/z)');
  });
  it('leaves fragments, mailto, tel and absolute urls untouched', () => {
    const b = { ...base, siteUrl: 'https://x.it' };
    const { markdown } = htmlToMarkdown(
      '<main><a href="#f">a</a> <a href="mailto:a@b.it">b</a> <a href="tel:+39">c</a> <a href="https://o.com/p">d</a></main>',
      b,
    );
    expect(markdown).toBe(
      '[a](#f) [b](mailto:a@b.it) [c](tel:+39) [d](https://o.com/p)',
    );
  });
  it('rewrites image sources to absolute urls', () => {
    expect(
      htmlToMarkdown('<main><img src="/i/a.png" alt="pic"></main>', {
        ...base,
        siteUrl: 'https://x.it',
      }).markdown,
    ).toBe('![pic](https://x.it/i/a.png)');
    expect(
      htmlToMarkdown('<main><img src="a.png" alt="pic"></main>', base).markdown,
    ).toBe('![pic](https://x.it/blog/a.png)');
  });
  it('decodes html entities', () => {
    expect(
      htmlToMarkdown(
        '<main><p>Fish &amp; chips &mdash; caf&eacute;</p></main>',
        base,
      ).markdown,
    ).toBe('Fish & chips — café');
  });
  it('takes the title from the first h1', () => {
    expect(
      htmlToMarkdown('<main><h1>Hello <em>x</em></h1><h1>Two</h1></main>', base)
        .title,
    ).toBe('Hello x');
    expect(
      htmlToMarkdown('<main><p>no heading</p></main>', base).title,
    ).toBeUndefined();
  });
  it('returns empty markdown for empty input', () => {
    expect(htmlToMarkdown('', base)).toEqual({ markdown: '' });
  });
});

describe('htmlToMarkdown title scope', () => {
  it('ignores an h1 in a dropped header', () => {
    expect(
      htmlToMarkdown(
        '<body><header><h1>SITE</h1></header><main><p>x</p></main></body>',
        base,
      ).title,
    ).toBeUndefined();
  });
});

describe('elementsToMarkdown', () => {
  it('keeps the elements apart and takes the first h1 of any', () => {
    const { document } = parseDocument(
      '<article>one</article><article><h1>Two</h1>text</article>',
    );
    expect(elementsToMarkdown(mainContent(document), base)).toEqual({
      title: 'Two',
      markdown: 'one\n\n# Two\n\ntext',
    });
  });

  it('leaves the head out of a document without body tags', () => {
    expect(htmlToMarkdown('<title>T</title><p>one</p>', base)).toEqual({
      markdown: 'one',
    });
  });
});

describe('splitFrontmatter', () => {
  it('splits the leading block from the body', () => {
    expect(splitFrontmatter('---\ntitle: A\n---\n\nx\n')).toEqual({
      front: { title: 'A' },
      body: 'x\n',
    });
    expect(splitFrontmatter('---\r\ntitle: A\r\n---\r\nx')).toEqual({
      front: { title: 'A' },
      body: 'x',
    });
    expect(splitFrontmatter('---\n---\nx\n---\n')).toEqual({
      front: {},
      body: 'x\n---\n',
    });
  });

  it('takes a text without frontmatter whole', () => {
    for (const body of [
      '# A\n\n---\n\nx\n',
      '---\nopen\n',
      '---\n\nJust text\n\n---\n',
      '---\na: [\n---\nx',
    ])
      expect(splitFrontmatter(body)).toEqual({ front: {}, body });
  });

  it('reads back what markdownDocument writes', () => {
    const front = { title: 'A: "b" # 2', url: '/a', date: '2026-01-02' };
    const document = markdownDocument(front, 'Body\n');
    expect(document).toMatch(
      /^---\ntitle: .*\nurl: \/a\ndate: .*\n---\n\nBody\n$/,
    );
    expect(splitFrontmatter(document)).toEqual({ front, body: 'Body\n' });
  });
});
