import { describe, expect, it } from 'vitest';
import { scanHtml } from './scan-html';

const doc = (head: string) =>
  `<!DOCTYPE html><html><head>${head}</head><body></body></html>`;

describe('scanHtml', () => {
  it('reads title, description and canonical', () => {
    expect(
      scanHtml(
        doc(
          '<title>A &amp; B</title><meta name="description" content="About it"><link rel="canonical" href="https://example.com/a">',
        ),
      ),
    ).toEqual({
      title: 'A & B',
      description: 'About it',
      canonical: 'https://example.com/a',
      noindex: false,
    });
  });

  it.each(['noindex', 'noindex, follow', 'NOINDEX', 'none'])(
    'robots "%s" is noindex',
    (content) => {
      expect(
        scanHtml(doc(`<meta name="Robots" content="${content}">`)).noindex,
      ).toBe(true);
    },
  );

  it('an indexable robots meta, a comment and a template are not noindex', () => {
    const html = doc(
      '<meta name="robots" content="index, follow"><!-- <meta name="robots" content="noindex"> --><template><meta name="robots" content="noindex"></template>',
    );
    expect(scanHtml(html)).toEqual({ noindex: false });
  });
});
