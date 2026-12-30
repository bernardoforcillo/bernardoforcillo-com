import { describe, expect, it } from 'vitest';
import { scanPage } from './page';

const doc = (head: string, body = '', lang = '') =>
  `<!DOCTYPE html><html${lang ? ` lang="${lang}"` : ''}><head>${head}</head><body>${body}</body></html>`;

describe('scanPage', () => {
  it('reads noindex from the googlebot meta', () => {
    const page = scanPage(doc('<meta name="googlebot" content="noindex">'));
    expect(page.robots.noindex).toBe(true);
  });

  it('reads the meta refresh target', () => {
    const page = scanPage(
      doc('<meta http-equiv="Refresh" content="0; URL=\'/en/\'">'),
    );
    expect(page.refresh).toBe('/en/');
  });

  it('ignores a meta refresh for visitors without JavaScript', () => {
    const page = scanPage(
      doc(
        '<noscript><meta http-equiv="refresh" content="0;url=/nojs"></noscript>',
      ),
    );
    expect(page.refresh).toBeUndefined();
  });

  it('reads Open Graph tags written with name', () => {
    const page = scanPage(
      doc(
        '<meta name="og:url" content="/a"><meta name="article:modified_time" content="2026-01-02"><meta property="og:title" name="x" content="T">',
      ),
    );
    expect(page.og).toEqual({
      'og:url': '/a',
      'article:modified_time': '2026-01-02',
      'og:title': 'T',
    });
  });

  it('counts words of scripts written without spaces', () => {
    const thai = 'ภาษาไทยเขียนติดกันโดยไม่เว้นวรรคระหว่างคำ'.repeat(20);
    const page = scanPage(doc('', `<main>${thai}</main>`));
    expect(page.wordCount).toBeGreaterThan(200);
  });

  it('reads head facts', () => {
    const page = scanPage(
      doc(
        [
          '<title>Titolo</title>',
          '<meta name="description" content="Descrizione">',
          '<meta name="robots" content="noindex, nofollow">',
          '<link rel="canonical" href="https://example.com/a">',
          '<link rel="alternate" hreflang="it" href="https://example.com/a">',
          '<link rel="alternate" hreflang="en" href="https://example.com/en/a">',
          '<link rel="alternate" type="text/markdown" href="/a.md">',
          '<meta property="og:title" content="OG">',
          '<meta property="article:modified_time" content="2026-01-02">',
        ].join(''),
        '',
        'it',
      ),
    );
    expect(page.title).toBe('Titolo');
    expect(page.description).toBe('Descrizione');
    expect(page.robots).toEqual({ noindex: true, nofollow: true });
    expect(page.canonical).toBe('https://example.com/a');
    expect(page.lang).toBe('it');
    expect(page.hreflang).toEqual([
      { lang: 'it', href: 'https://example.com/a' },
      { lang: 'en', href: 'https://example.com/en/a' },
    ]);
    expect(page.markdownAlternate).toBe('/a.md');
    expect(page.og).toEqual({
      'og:title': 'OG',
      'article:modified_time': '2026-01-02',
    });
  });

  it('ignores template and svg', () => {
    const page = scanPage(
      doc(
        '<template><title>No</title></template>',
        '<svg><a href="/svg">s</a></svg><a href="/yes" rel="nofollow"> Yes\n <b>sir</b></a>',
      ),
    );
    expect(page.title).toBeUndefined();
    expect(page.links).toEqual([
      { href: '/yes', rel: 'nofollow', text: 'Yes sir' },
    ]);
  });

  it('counts h1 and words in main', () => {
    const page = scanPage(
      doc(
        '',
        '<p>outside</p><main><nav>menu items</nav><h1>One</h1><h1>Two</h1><p>three four</p><script>var x = 1;</script><style>p {}</style><footer>bye now</footer></main>',
      ),
    );
    expect(page.h1Count).toBe(2);
    expect(page.mainText).toBe('One Two three four');
    expect(page.wordCount).toBe(4);
  });

  it('keeps words apart across blocks but not across inline elements', () => {
    const page = scanPage(
      doc('', '<main><p>one</p><p>t<b>w</b>o<br>three</p></main>'),
    );
    expect(page.mainText).toBe('one two three');
    expect(page.wordCount).toBe(3);
  });

  it('falls back to article, then body', () => {
    expect(scanPage(doc('', '<p>no</p><article>yes</article>')).mainText).toBe(
      'yes',
    );
    expect(
      scanPage(doc('<title>T</title>', '<header>h</header><p>a b</p>'))
        .mainText,
    ).toBe('a b');
  });

  it('counts no words in a client-only shell', () => {
    const page = scanPage(
      doc('', '<div id=root></div><noscript>You need JavaScript</noscript>'),
    );
    expect(page.wordCount).toBe(0);
  });

  it('without main, reads every top-level article once', () => {
    const page = scanPage(
      doc(
        '',
        '<article>one<article>two</article></article><p>no</p><article>three</article>',
      ),
    );
    expect(page.mainText).toBe('one two three');
  });

  it('counts CJK characters as half a word each', () => {
    // 5 CJK characters (round(2.5) = 3) and one Latin word.
    expect(scanPage(doc('', '<main>日本語です。 Vite</main>')).wordCount).toBe(
      4,
    );
  });

  it('keeps unparseable JSON-LD with an error', () => {
    const valid = { '@type': 'WebPage', name: 'A &amp; <b>' };
    const [bad, good] = scanPage(
      doc(
        `<script type="application/ld+json">{"@type": }</script><script type="application/ld+json">${JSON.stringify(valid)}</script>`,
      ),
    ).jsonLd;
    expect(bad?.raw).toBe('{"@type": }');
    expect(bad?.error).toEqual(expect.any(String));
    expect(bad?.value).toBeUndefined();
    expect(good?.value).toEqual(valid);
    expect(good?.error).toBeUndefined();
  });

  it('does not throw on an empty or bare document', () => {
    expect(scanPage('')).toMatchObject({ h1Count: 0, wordCount: 0 });
    expect(scanPage('<!DOCTYPE html><title>T</title><p>one</p>')).toMatchObject(
      { title: 'T', mainText: 'one' },
    );
  });

  it('scanPage gives mainMarkdown only when asked', () => {
    const html = doc(
      '',
      '<nav>menu</nav><main><h2>Hi</h2><p>Text <a href="/x">x</a></p></main>',
    );
    const markdown = { url: '/a', siteUrl: 'https://example.com' };
    const page = scanPage(html, { markdown });
    expect(page.mainMarkdown).toContain('## Hi');
    expect(page.mainMarkdown).toContain('[x](https://example.com/x)');
    expect(page.mainMarkdown).not.toContain('menu');
    expect(page).not.toHaveProperty('mainTitle');
    expect(scanPage(html).mainMarkdown).toBeUndefined();
    expect(
      scanPage(doc('', '<main><h1>A <i>b</i></h1></main>'), { markdown })
        .mainTitle,
    ).toBe('A b');
  });

  it('resolves the links of mainMarkdown against <base href>', () => {
    const page = scanPage(
      doc('<base href="/docs/">', '<main><a href="x">x</a></main>'),
      { markdown: { url: '/a/b', siteUrl: 'https://example.com' } },
    );
    expect(page.mainMarkdown).toBe('[x](https://example.com/docs/x)');
  });
});
