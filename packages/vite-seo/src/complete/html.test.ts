import { describe, expect, it } from 'vitest';
import { escapeAttr, insertHead, stripSiteName } from './html';

describe('insertHead', () => {
  it('inserts before the first real </head>', () => {
    const before =
      '<html><head><!-- </head> --><template><p></head></p></template><title>A</title>';
    expect(insertHead(`${before}</HEAD ><body></head></body>`, '<b $&>')).toBe(
      `${before}<b $&></HEAD ><body></head></body>`,
    );
  });

  it('skips a </head> in a script, a title or an attribute', () => {
    const before =
      '<head><script>"</head>"</script><title></head></title><meta content="</head>">';
    expect(insertHead(`${before}</head>`, 'X')).toBe(`${before}X</head>`);
  });

  it('returns undefined without </head>', () => {
    expect(insertHead('<title>A</title><p>B', 'X')).toBeUndefined();
    expect(insertHead('<!-- </head> -->', 'X')).toBeUndefined();
    expect(insertHead('<title>A</title><body></head>', 'X')).toBeUndefined();
  });
});

describe('escapeAttr', () => {
  it('escapes what ends an attribute or starts a tag', () => {
    expect(escapeAttr('a&"<>')).toBe('a&amp;&quot;&lt;&gt;');
  });
});

describe('stripSiteName', () => {
  it('takes the site name off the end of a title', () => {
    for (const separator of ['|', '-', '–', '—'])
      expect(stripSiteName(`Blog ${separator} Example`, 'Example')).toBe(
        'Blog',
      );
  });

  it('leaves every other title as it is', () => {
    expect(stripSiteName('Example', 'Example')).toBe('Example');
    expect(stripSiteName('A | B', 'Example')).toBe('A | B');
    expect(stripSiteName('A | My Example', 'Example')).toBe('A | My Example');
    expect(stripSiteName('A | Example')).toBe('A | Example');
  });
});
