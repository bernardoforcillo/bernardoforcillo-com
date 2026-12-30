import { describe, expect, it } from 'vitest';
import { ALL_RULES, checkSite } from '../run';
import { correctPage, correctSite } from '../test-helpers';
import { structuredRules } from './structured';

const DOCS =
  'https://developers.google.com/search/docs/appearance/structured-data';

/** The findings for a post whose JSON-LD is in `blocks`. */
const post = (...blocks: unknown[]) => {
  const head = blocks
    .map(
      (b) =>
        `<script type="application/ld+json">${
          typeof b === 'string' ? b : JSON.stringify(b)
        }</script>`,
    )
    .join('');
  const site = correctSite({
    '/blog/post': correctPage('/blog/post', { jsonLd: '', head }),
  });
  return checkSite(site, structuredRules).findings;
};
const messages = (...blocks: unknown[]) =>
  post(...blocks).map((f) => [f.rule, f.message]);

const article = {
  '@type': 'Article',
  headline: 'H',
  image: '/cover.png',
  datePublished: '2026-01-02',
  dateModified: '2026-01-03',
  author: { '@type': 'Person', name: 'Ada' },
};

describe('structured data rules', () => {
  it('passes on a correct page', () => {
    expect(checkSite(correctSite(), structuredRules).findings).toEqual([]);
    expect(checkSite(correctSite(), ALL_RULES).findings).toEqual([]);
  });

  it('jsonld-invalid reports the parse error', () => {
    const [finding, ...rest] = post('{"@type":');
    expect(rest).toEqual([]);
    expect(finding).toMatchObject({
      rule: 'jsonld-invalid',
      severity: 'error',
      page: '/blog/post',
      docs: `${DOCS}/intro-structured-data`,
    });
    expect(finding?.message).toMatch(/^invalid JSON-LD: .+/);
  });

  it('jsonld-unknown-type fires once for a type schema.org lacks', () => {
    expect(messages([{ '@type': 'Artical' }, { '@type': 'Artical' }])).toEqual([
      ['jsonld-unknown-type', 'unknown schema.org type "Artical"'],
    ]);
  });

  it('skips prefixed types, IRIs, data types and typed values', () => {
    expect(
      messages({
        '@context': { '@vocab': 'https://schema.org/', ex: 'urn:x:' },
        '@type': ['ex:Thing', 'https://schema.org/Thing'],
        birth: { '@value': '2026', '@type': 'xsd:gYear' },
        name: { '@type': 'Text' },
      }),
    ).toEqual([]);
  });

  it('jsonld-required fires for a Product with no name and no offer', () => {
    const findings = post({ '@type': 'Product' });
    expect(findings.map((f) => [f.message, f.docs])).toEqual([
      ['Product is missing name', `${DOCS}/product`],
      [
        'Product is missing one of offers, review, aggregateRating',
        `${DOCS}/product`,
      ],
    ]);
  });

  it('does not ask an offer of a reviewed or offered product', () => {
    const product = { '@type': 'Product', name: 'P' };
    expect(messages({ '@type': 'Review', itemReviewed: product })).toEqual([]);
  });

  it('checks the questions of a FAQPage, and no others', () => {
    expect(
      messages(
        {
          '@type': 'FAQPage',
          mainEntity: [
            { '@type': 'Question', name: 'Q', acceptedAnswer: { '@id': '#a' } },
            { '@type': 'Question' },
          ],
        },
        { '@type': 'Answer', '@id': '#a', text: 'A' },
      ),
    ).toEqual([
      ['jsonld-required', 'Question is missing name'],
      ['jsonld-required', 'Question is missing acceptedAnswer.text'],
    ]);
    expect(messages({ '@type': 'FAQPage' })).toEqual([
      ['jsonld-required', 'FAQPage is missing mainEntity'],
    ]);
    expect(
      messages({ '@type': 'QAPage', mainEntity: { '@type': 'Question' } }),
    ).toEqual([]);
  });

  it('checks the items of a BreadcrumbList', () => {
    expect(
      messages({
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home' },
          { '@type': 'ListItem' },
        ],
      }),
    ).toEqual([
      ['jsonld-required', 'ListItem is missing item'],
      ['jsonld-required', 'ListItem is missing position'],
      ['jsonld-required', 'ListItem is missing name'],
    ]);
  });

  it('accepts a breadcrumb named by its item', () => {
    expect(
      messages({
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            item: { '@id': 'https://example.com/', name: 'Home' },
          },
          { '@type': 'ListItem', position: 2, name: 'Here' },
        ],
      }),
    ).toEqual([]);
  });

  it('jsonld-recommended fires for every Article type', () => {
    const { image: _, ...rest } = article;
    for (const type of ['Article', 'NewsArticle', 'Report']) {
      expect(messages({ ...rest, '@type': type })).toEqual([
        ['jsonld-recommended', `${type} is missing image`],
      ]);
    }
  });

  it('does not judge an article that is only mentioned', () => {
    expect(
      messages({
        ...article,
        citation: { '@type': 'ScholarlyArticle', name: 'Paper' },
      }),
    ).toEqual([]);
  });

  it('jsonld-dangling-id fires on a reference to no node', () => {
    expect(messages({ ...article, author: { '@id': '#nobody' } })).toEqual([
      ['jsonld-dangling-id', 'no node on the site has the @id "#nobody"'],
    ]);
  });

  it('takes links and foreign identifiers for no dangling reference', () => {
    expect(
      messages({
        ...article,
        mainEntityOfPage: { '@id': 'https://example.com/blog/post' },
        about: { '@id': 'https://www.wikidata.org/entity/Q42' },
      }),
    ).toEqual([]);
  });

  it('graph and multi-block @id resolve', () => {
    const person = {
      '@context': 'https://schema.org',
      '@type': 'Person',
      '@id': 'https://example.com/#me',
      name: 'Ada',
    };
    const graph = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          ...article,
          '@type': ['Article', 'BlogPosting'],
          author: { '@id': 'https://example.com/#me' },
        },
      ],
    };
    expect(messages(person, graph)).toEqual([]);
  });

  it('jsonld-dangling-id resolves an @id defined on another page', () => {
    const jsonLd = (value: unknown) =>
      `<script type="application/ld+json">${JSON.stringify(value)}</script>`;
    const org = { '@type': 'Organization', name: 'O' };
    const noindex = '<meta name="robots" content="noindex">';
    const site = correctSite({
      '/org': correctPage('/org', {
        head:
          noindex +
          jsonLd([
            { ...org, '@id': 'https://example.com/#org' },
            { ...org, '@id': '#here' },
          ]),
      }),
      '/blog/post': correctPage('/blog/post', {
        head: jsonLd({
          ...article,
          publisher: { '@id': 'https://example.com/#org' },
          sponsor: { '@id': 'https://example.com/org#here' },
          // Relative to this page, where no node has it.
          editor: { '@id': '#here' },
        }),
      }),
    });
    expect(
      checkSite(site, structuredRules).findings.map((f) => f.message),
    ).toEqual(['no node on the site has the @id "#here"']);
  });

  it('compares the hosts of an @id as host names', () => {
    const site = correctSite(
      {
        '/blog/post': correctPage('/blog/post', {
          head: `<script type="application/ld+json">${JSON.stringify({
            ...article,
            publisher: { '@id': 'https://www.example.com/#nobody' },
          })}</script>`,
        }),
      },
      { aliasHosts: ['WWW.Example.com.'] },
    );
    expect(
      checkSite(site, structuredRules).findings.map((f) => f.rule),
    ).toEqual(['jsonld-dangling-id']);
  });

  it('leaves a missing author and missing dates to their own rules', () => {
    const rules = (jsonLd: object) =>
      checkSite(
        correctSite({
          '/blog/post': correctPage('/blog/post', { jsonLd }),
        }),
        ALL_RULES,
      ).findings.map((f) => [f.rule, f.message]);
    const { author, datePublished, dateModified, ...bare } = article;
    expect(rules(bare)).toEqual([
      ['article-no-author', 'the article has no author'],
      ['article-no-date', 'the article has no publication date'],
    ]);
    // With one of the dates, the other is the one missing fact.
    expect(rules({ ...bare, author, datePublished })).toEqual([
      ['jsonld-recommended', 'Article is missing dateModified'],
    ]);
    expect(rules({ ...bare, author, dateModified })).toEqual([
      ['jsonld-recommended', 'Article is missing datePublished'],
    ]);
  });

  it('passes a correct Product and a complete FAQPage', () => {
    const offer = { '@type': 'Offer', price: '1', priceCurrency: 'EUR' };
    expect(messages({ '@type': 'Product', name: 'P', offers: offer })).toEqual(
      [],
    );
    const question = (name: string) => ({
      '@type': 'Question',
      name,
      acceptedAnswer: { '@type': 'Answer', text: 'A' },
    });
    expect(
      messages({
        '@type': 'FAQPage',
        mainEntity: [question('One?'), question('Two?')],
      }),
    ).toEqual([]);
  });
});
