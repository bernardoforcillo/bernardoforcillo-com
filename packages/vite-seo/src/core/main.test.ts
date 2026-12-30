import { describe, expect, it } from 'vitest';
import { mainContent, parseDocument } from './main';

const ids = (html: string) =>
  mainContent(parseDocument(html).document).map((el) => el.id || el.localName);

const page = (body: string) =>
  `<!doctype html><html><head><title>T</title></head><body>${body}</body></html>`;

describe('mainContent', () => {
  it('mainContent picks main, then articles, then the densest block, then body', () => {
    expect(
      ids(
        page(
          '<template><main id="no"></main></template><article></article><main id="a"></main><main id="b"></main>',
        ),
      ),
    ).toEqual(['a']);
    expect(
      ids(
        page(
          '<article id="a"><article id="in"></article></article><article id="b"></article>',
        ),
      ),
    ).toEqual(['a', 'b']);
    expect(
      ids(
        page(
          '<footer><div id="f"><p>A very long legal notice, longer than all.</p></div></footer><div id="wrap"><p>Short</p><section id="s"><p>Some more</p><p>text here</p></section></div>',
        ),
      ),
    ).toEqual(['s']);
    expect(ids(page('<div><span>No paragraph</span></div>'))).toEqual(['body']);
  });

  it('gives a tie to the first block and counts collapsed text', () => {
    expect(
      ids(
        page(
          '<div id="a"><p>one\n      two</p></div><div id="b"><p>one two</p></div>',
        ),
      ),
    ).toEqual(['a']);
    expect(ids(page('<div><p> </p></div>'))).toEqual(['body']);
  });

  it('gives no score to empty paragraphs, however many', () => {
    expect(
      ids(page('<ul><li>All the content</li></ul><div><p></p><p></p></div>')),
    ).toEqual(['body']);
    expect(
      ids(
        page(
          '<h1>Gallery</h1><div><p><img src="a.png"></p><p><img src="b.png"></p></div>',
        ),
      ),
    ).toEqual(['body']);
  });

  it('takes the whole document without a body', () => {
    expect(ids('<title>T</title><p>one')).toEqual(['html']);
    expect(ids('')).toEqual(['html']);
  });
});
