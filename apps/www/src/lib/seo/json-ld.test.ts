import { describe, expect, it } from 'vitest';
import {
  buildBlogPostingJsonLd,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildCreativeWorkJsonLd,
  buildDefinedTermSetJsonLd,
  buildFaqJsonLd,
  buildHomeJsonLdGraph,
  buildProfilePageJsonLd,
} from './json-ld';

describe('buildFaqJsonLd', () => {
  it('turns each pair into a Question with an accepted Answer', () => {
    const node = buildFaqJsonLd('/blog/security/t', [
      { question: 'When?', answer: 'Now.' },
    ]);
    expect(node['@type']).toBe('FAQPage');
    expect(node['@id']).toBe(
      'https://bernardoforcillo.com/blog/security/t#faq',
    );
    expect(node.mainEntity).toEqual([
      {
        '@type': 'Question',
        name: 'When?',
        acceptedAnswer: { '@type': 'Answer', text: 'Now.' },
      },
    ]);
  });
});

describe('buildBlogPostingJsonLd about', () => {
  it('links each entity to its authoritative page', () => {
    const node = buildBlogPostingJsonLd({
      title: 'T',
      description: 'D',
      path: '/blog/security/t',
      datePublished: '2026-11-11',
      about: [{ name: 'CRA', url: 'https://eur-lex.europa.eu/x' }],
    });
    expect(node.about).toEqual([
      { '@type': 'Thing', name: 'CRA', sameAs: 'https://eur-lex.europa.eu/x' },
    ]);
  });
});

describe('buildBlogPostingJsonLd image', () => {
  it('points the article at its share image with an absolute URL', () => {
    const node = buildBlogPostingJsonLd({
      title: 'T',
      description: 'D',
      path: '/blog/security/t',
      datePublished: '2026-11-11',
      image: { path: '/og/blog/security/t.png', width: 1200, height: 630 },
    });
    expect(node.image).toEqual({
      '@type': 'ImageObject',
      url: 'https://bernardoforcillo.com/og/blog/security/t.png',
      width: 1200,
      height: 630,
    });
  });
});

describe('buildHomeJsonLdGraph', () => {
  const graph = buildHomeJsonLdGraph();

  it('is a schema.org graph of Person, WebSite and WebPage', () => {
    expect(graph['@context']).toBe('https://schema.org');
    expect(graph['@graph'].map((node) => node['@type'])).toEqual([
      'Person',
      'WebSite',
      'WebPage',
    ]);
  });

  it('keeps the person node identity stable', () => {
    expect(graph['@graph'][0]['@id']).toBe(
      'https://bernardoforcillo.com/#person',
    );
    expect(graph['@graph'][0].sameAs).toContain(
      'https://orcid.org/0000-0003-3536-0244',
    );
  });
});

describe('buildBlogPostingJsonLd', () => {
  it('defaults dateModified to datePublished and absolutises the url', () => {
    const node = buildBlogPostingJsonLd({
      title: 'Hello World',
      description: 'Why.',
      path: '/blog/engineering/hello-world',
      datePublished: '2026-04-16',
      articleSection: 'engineering',
      keywords: ['engineering'],
    });
    expect(node['@type']).toBe('BlogPosting');
    expect(node.dateModified).toBe('2026-04-16');
    expect(node.url).toBe(
      'https://bernardoforcillo.com/blog/engineering/hello-world',
    );
    expect(node.articleSection).toBe('engineering');
    expect(node.citation).toBeUndefined();
    expect(node.timeRequired).toBeUndefined();
  });

  it('links the author to the site person and lists citations', () => {
    const node = buildBlogPostingJsonLd({
      title: 'T',
      description: 'D',
      path: '/blog/security/t',
      datePublished: '2026-11-11',
      wordCount: 1200,
      readingMinutes: 6,
      citations: [{ name: 'A', url: 'https://a.example' }],
    });
    expect(node['@id']).toBe(
      'https://bernardoforcillo.com/blog/security/t#article',
    );
    expect(node.author['@id']).toBe('https://bernardoforcillo.com/#person');
    expect(node.isPartOf['@id']).toBe('https://bernardoforcillo.com/#website');
    expect(node.timeRequired).toBe('PT6M');
    expect(node.citation).toEqual([
      { '@type': 'CreativeWork', name: 'A', url: 'https://a.example' },
    ]);
  });
});

describe('buildCreativeWorkJsonLd', () => {
  it('names the work and attributes the author', () => {
    const node = buildCreativeWorkJsonLd({
      title: 'Amaro',
      description: 'A framework.',
      path: '/projects/amaro',
      datePublished: '2026-06-11',
    });
    expect(node['@type']).toBe('CreativeWork');
    expect(node.name).toBe('Amaro');
    expect(node.author).toEqual({
      '@type': 'Person',
      name: 'Bernardo Forcillo',
      url: 'https://bernardoforcillo.com/',
    });
  });
});

describe('buildBreadcrumbJsonLd', () => {
  const node = buildBreadcrumbJsonLd([
    { name: 'Blog', path: '/blog' },
    { name: 'Hello World', path: '/blog/engineering/hello-world' },
  ]);

  it('prepends Home and numbers items from 1', () => {
    expect(node['@type']).toBe('BreadcrumbList');
    expect(node.itemListElement.map((el) => [el.position, el.name])).toEqual([
      [1, 'Home'],
      [2, 'Blog'],
      [3, 'Hello World'],
    ]);
  });

  it('absolutises every item url', () => {
    expect(node.itemListElement.map((el) => el.item)).toEqual([
      'https://bernardoforcillo.com/',
      'https://bernardoforcillo.com/blog',
      'https://bernardoforcillo.com/blog/engineering/hello-world',
    ]);
  });
});

describe('buildBlogPostingJsonLd typed entities', () => {
  it('marks a law as Legislation with its official reference', () => {
    const node = buildBlogPostingJsonLd({
      title: 'T',
      description: 'D',
      path: '/blog/security/t',
      datePublished: '2026-11-29',
      about: [
        {
          name: 'Cyber Resilience Act',
          url: 'https://eur-lex.europa.eu/eli/reg/2024/2847/oj',
          type: 'Legislation',
          identifier: 'Regulation (EU) 2024/2847',
        },
      ],
      mentions: [
        { name: 'BSI', url: 'https://www.bsi.bund.de', type: 'Organization' },
      ],
    });
    expect(node.about).toEqual([
      {
        '@type': 'Legislation',
        name: 'Cyber Resilience Act',
        legislationIdentifier: 'Regulation (EU) 2024/2847',
        url: 'https://eur-lex.europa.eu/eli/reg/2024/2847/oj',
        sameAs: 'https://eur-lex.europa.eu/eli/reg/2024/2847/oj',
      },
    ]);
    expect(node.mentions).toEqual([
      {
        '@type': 'Organization',
        name: 'BSI',
        sameAs: 'https://www.bsi.bund.de',
      },
    ]);
  });

  it('describes the author with profiles and topics', () => {
    const node = buildBlogPostingJsonLd({
      title: 'T',
      description: 'D',
      path: '/blog/security/t',
      datePublished: '2026-11-29',
    });
    expect(node.author.sameAs).toContain(
      'https://www.linkedin.com/in/bernardoforcillo/',
    );
    expect(node.author.knowsAbout).toContain('Cyber Resilience Act');
  });
});

describe('buildDefinedTermSetJsonLd', () => {
  it('gives each term an anchor on the page', () => {
    const node = buildDefinedTermSetJsonLd('/blog/compliance/g', 'Glossary', [
      {
        term: 'Support period',
        definition: 'At least five years.',
        anchor: 'support-period',
      },
    ]);
    expect(node['@type']).toBe('DefinedTermSet');
    expect(node.hasDefinedTerm).toEqual([
      {
        '@type': 'DefinedTerm',
        '@id': 'https://bernardoforcillo.com/blog/compliance/g#support-period',
        name: 'Support period',
        description: 'At least five years.',
        inDefinedTermSet:
          'https://bernardoforcillo.com/blog/compliance/g#terms',
      },
    ]);
  });
});

describe('the person entity', () => {
  const home = buildHomeJsonLdGraph()['@graph'][0];
  const about = buildProfilePageJsonLd('/about').mainEntity;

  it('is described the same way on the home page and on /about', () => {
    for (const key of [
      '@id',
      'name',
      'url',
      'jobTitle',
      'description',
      'sameAs',
      'knowsAbout',
    ] as const) {
      expect(about[key], key).toBeDefined();
      expect(home[key], key).toEqual(about[key]);
    }
  });

  it('lists each external profile once, and never this site', () => {
    const hosts = about.sameAs.map((url) => new URL(url).hostname);
    expect(new Set(hosts).size).toBe(hosts.length);
    expect(hosts).not.toContain('bernardoforcillo.com');
  });
});

describe('buildProfilePageJsonLd', () => {
  it('makes the author the page subject', () => {
    const node = buildProfilePageJsonLd('/about');
    expect(node['@type']).toBe('ProfilePage');
    expect(node.mainEntity['@id']).toBe('https://bernardoforcillo.com/#person');
  });
});

describe('buildCreativeWorkJsonLd with software details', () => {
  const input = {
    title: 'Ward',
    description: 'A scanner.',
    path: '/projects/ward',
    datePublished: '2026-12-16',
  };

  it('describes a free SoftwareApplication', () => {
    const node = buildCreativeWorkJsonLd({
      ...input,
      software: {
        category: 'SecurityApplication',
        operatingSystem: ['macOS', 'Linux'],
        license: 'https://www.gnu.org/licenses/agpl-3.0.html',
      },
      repoUrl: 'https://github.com/bernardoforcillo/ward',
    });
    expect(node).toMatchObject({
      '@type': 'SoftwareApplication',
      applicationCategory: 'SecurityApplication',
      operatingSystem: 'macOS, Linux',
      license: 'https://www.gnu.org/licenses/agpl-3.0.html',
      sameAs: 'https://github.com/bernardoforcillo/ward',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    });
  });

  it('stays a plain CreativeWork without them', () => {
    const node = buildCreativeWorkJsonLd(input);
    expect(node['@type']).toBe('CreativeWork');
    expect(node).not.toHaveProperty('offers');
  });
});

describe('buildCreativeWorkJsonLd with source code details', () => {
  it('describes a library as SoftwareSourceCode', () => {
    const node = buildCreativeWorkJsonLd({
      title: 'Amaro',
      description: 'A framework.',
      path: '/projects/amaro',
      datePublished: '2026-06-11',
      source: {
        language: 'Go',
        version: '0.5.0',
        license: 'https://opensource.org/license/mit',
      },
      repoUrl: 'https://github.com/bernardoforcillo/amaro',
    });
    expect(node).toMatchObject({
      '@type': 'SoftwareSourceCode',
      programmingLanguage: 'Go',
      version: '0.5.0',
      license: 'https://opensource.org/license/mit',
      codeRepository: 'https://github.com/bernardoforcillo/amaro',
    });
  });
});

describe('buildCollectionPageJsonLd', () => {
  it('lists the hub pages as a positioned ItemList', () => {
    const node = buildCollectionPageJsonLd({
      name: 'Hub',
      description: 'A hub.',
      path: '/blog/security',
      items: [
        { name: 'A', path: '/blog/security/a' },
        { name: 'B', path: '/blog/security/b' },
      ],
    });
    expect(node['@type']).toBe('CollectionPage');
    expect(node.url).toBe('https://bernardoforcillo.com/blog/security');
    expect(node.mainEntity.numberOfItems).toBe(2);
    expect(node.mainEntity.itemListElement[1]).toEqual({
      '@type': 'ListItem',
      position: 2,
      name: 'B',
      url: 'https://bernardoforcillo.com/blog/security/b',
    });
  });
});
