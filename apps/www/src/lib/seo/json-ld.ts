import {
  AUTHOR_KNOWS_ABOUT,
  AUTHOR_NAME,
  AUTHOR_SAME_AS,
  AUTHOR_URL,
  SITE_URL,
} from './site';
import { absoluteUrl } from './title';

type SchemaNode = Record<string, unknown>;

const PERSON_REFERENCE = {
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': `${SITE_URL}/#person`,
  name: 'Bernardo Forcillo',
  givenName: 'Bernardo',
  familyName: 'Forcillo',
};

const WEBSITE_REFERENCE = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: `${SITE_URL}/`,
};

/**
 * The return type is annotated, not inferred. An unannotated `'@graph'` array
 * literal infers `(PersonNode | WebSiteNode | WebPageNode)[]` — `satisfies`
 * preserves that union rather than widening it — and every property access on
 * an element that only one member declares (`'@id'`, `sameAs`) is then TS2339.
 * Vitest transpiles without typechecking so the tests would still pass, but
 * `tsc` over packages/seo would not.
 */
export const buildHomeJsonLdGraph = (): {
  '@context': string;
  '@graph': SchemaNode[];
} => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      '@id': `${SITE_URL}/#person`,
      name: 'Bernardo Forcillo',
      givenName: 'Bernardo',
      familyName: 'Forcillo',
      url: `${SITE_URL}/`,
      jobTitle: 'Software Engineer',
      knowsAbout: AUTHOR_KNOWS_ABOUT,
      birthDate: '2000-04-13T10:30:00.000+02:00',
      birthPlace: {
        '@context': 'https://schema.org',
        '@type': 'Place',
        address: {
          '@context': 'https://schema.org',
          '@type': 'PostalAddress',
          addressLocality: 'Taranto',
          postalCode: '74121',
          addressRegion: 'TA',
          addressCountry: 'IT',
        },
      },
      homeLocation: [
        {
          '@context': 'https://schema.org',
          '@type': 'Place',
          name: 'Pisa',
          address: {
            '@context': 'https://schema.org',
            '@type': 'PostalAddress',
            addressLocality: 'Pisa',
            postalCode: '56121',
            addressRegion: 'PI',
            addressCountry: 'IT',
          },
        },
      ],
      memberOf: {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        '@id': 'https://syskrack.org/#organization',
        name: 'A.P.S. Syskrack Giuseppe Porsia',
        url: 'https://syskrack.org',
      },
      worksFor: {
        '@context': 'https://schema.org',
        '@type': 'Organization',
        name: 'Ganiga Innovation',
        url: 'https://ganiga.ai',
      },
      sameAs: [
        'https://g.co/kgs/vQk8YD',
        'https://www.facebook.com/bforcillo',
        'https://github.com/bernardoforcillo',
        `${SITE_URL}/#person`,
        'https://orcid.org/0000-0003-3536-0244',
        'https://www.wikidata.org/wiki/Q111416328',
        'https://www.facebook.com/bernardo.forcillo',
        'https://www.instagram.com/bernardoforcillo',
        'https://www.linkedin.com/in/bernardoforcillo/',
        'https://x.com/bernforcillo',
        'https://www.youtube.com/channel/UClKcECSWHukazKYnN5tTjSQ',
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: 'Website of Bernardo Forcillo',
      author: PERSON_REFERENCE,
      accountablePerson: PERSON_REFERENCE,
      copyrightHolder: PERSON_REFERENCE,
      maintainer: PERSON_REFERENCE,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'Bernardo Forcillo - Software Engineer & Polymath Builder',
      description:
        'Software Engineer building technologies for innovators, professionals and enthusiasts.',
      url: `${SITE_URL}/`,
      inLanguage: 'en',
      isPartOf: WEBSITE_REFERENCE,
      mainEntityOfPage: `${SITE_URL}/`,
      subjectOf: {
        ...WEBSITE_REFERENCE,
        name: 'Bernardo Forcillo - Sito Web',
      },
      publisher: PERSON_REFERENCE,
    },
  ],
});

const AUTHOR_NODE = {
  '@type': 'Person',
  name: AUTHOR_NAME,
  url: AUTHOR_URL,
};

/**
 * The author as the same entity the home page graph declares, by `@id`, with
 * the profiles and topics that let an answer engine judge the source.
 */
const PERSON_NODE = {
  '@type': 'Person',
  '@id': `${SITE_URL}/#person`,
  name: AUTHOR_NAME,
  url: AUTHOR_URL,
  sameAs: AUTHOR_SAME_AS,
  knowsAbout: AUTHOR_KNOWS_ABOUT,
};

export type Entity = {
  name: string;
  url: string;
  type?:
    | 'Thing'
    | 'Legislation'
    | 'Organization'
    | 'CreativeWork'
    | 'DefinedTerm';
  identifier?: string;
};

/**
 * A schema.org node for something a page is about or mentions. A law carries
 * its official reference as `legislationIdentifier` and its EUR-Lex page as
 * `url`, so it reads as the act itself rather than a page about it.
 */
const entityNode = ({ name, url, type, identifier }: Entity) =>
  type === 'Legislation'
    ? {
        '@type': 'Legislation',
        name,
        legislationIdentifier: identifier,
        url,
        sameAs: url,
      }
    : { '@type': type ?? 'Thing', name, sameAs: url, identifier };

export type ArticleJsonLdInput = {
  title: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified?: string;
  keywords?: string[];
  articleSection?: string;
  wordCount?: number;
  /** Whole minutes; emitted as an ISO 8601 duration. */
  readingMinutes?: number;
  citations?: { name: string; url: string }[];
  /** Entities the post is about; `url` is an authoritative page for each. */
  about?: Entity[];
  /** Entities the post discusses without being about them. */
  mentions?: Entity[];
  /** The share image, root-relative; Google's Article rich results use it. */
  image?: { path: string; width: number; height: number };
};

export const buildBlogPostingJsonLd = ({
  title,
  description,
  path,
  datePublished,
  dateModified,
  keywords,
  articleSection,
  wordCount,
  readingMinutes,
  citations,
  about,
  mentions,
  image,
}: ArticleJsonLdInput) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  '@id': `${absoluteUrl(path)}#article`,
  headline: title,
  description,
  datePublished,
  dateModified: dateModified ?? datePublished,
  mainEntityOfPage: { '@type': 'WebPage', '@id': absoluteUrl(path) },
  url: absoluteUrl(path),
  inLanguage: 'en',
  isPartOf: { '@type': 'WebSite', '@id': `${SITE_URL}/#website` },
  image: image
    ? {
        '@type': 'ImageObject',
        url: absoluteUrl(image.path),
        width: image.width,
        height: image.height,
      }
    : undefined,
  author: PERSON_NODE,
  publisher: PERSON_NODE,
  keywords: keywords?.join(','),
  articleSection,
  wordCount,
  timeRequired: readingMinutes ? `PT${readingMinutes}M` : undefined,
  citation: citations?.length
    ? citations.map(({ name, url }) => ({
        '@type': 'CreativeWork',
        name,
        url,
      }))
    : undefined,
  about: about?.length ? about.map(entityNode) : undefined,
  mentions: mentions?.length ? mentions.map(entityNode) : undefined,
});

/**
 * Question-and-answer pairs the page shows as its FAQ section. Only emit it
 * for answers visible on the page: the markup must match the content.
 */
export const buildFaqJsonLd = (
  path: string,
  items: { question: string; answer: string }[],
) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  '@id': `${absoluteUrl(path)}#faq`,
  mainEntity: items.map(({ question, answer }) => ({
    '@type': 'Question',
    name: question,
    acceptedAnswer: { '@type': 'Answer', text: answer },
  })),
});

export type CreativeWorkJsonLdInput = {
  title: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified?: string;
  keywords?: string[];
  /** Set for a project that is a program people install. */
  software?: {
    category: string;
    operatingSystem: string[];
    license: string;
  };
  repoUrl?: string;
  /** Set for a library: code people build with rather than a program they run. */
  source?: {
    language: string;
    version: string;
    license: string;
  };
};

export const buildCreativeWorkJsonLd = ({
  title,
  description,
  path,
  datePublished,
  dateModified,
  keywords,
  software,
  source,
  repoUrl,
}: CreativeWorkJsonLdInput) => ({
  '@context': 'https://schema.org',
  '@type': software
    ? 'SoftwareApplication'
    : source
      ? 'SoftwareSourceCode'
      : 'CreativeWork',
  ...(source && {
    programmingLanguage: source.language,
    version: source.version,
    license: source.license,
    ...(repoUrl && { codeRepository: repoUrl }),
  }),
  ...(software && {
    applicationCategory: software.category,
    operatingSystem: software.operatingSystem.join(', '),
    license: software.license,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
    ...(repoUrl && { sameAs: repoUrl }),
  }),
  name: title,
  description,
  datePublished,
  dateModified: dateModified ?? datePublished,
  url: absoluteUrl(path),
  inLanguage: 'en',
  author: AUTHOR_NODE,
  keywords: keywords?.join(','),
});

export type BreadcrumbItem = {
  name: string;
  /** Root-relative path; the last item is the current page. */
  path: string;
};

/** Home is prepended, so callers list only the trail below it. */
export const buildBreadcrumbJsonLd = (trail: BreadcrumbItem[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: 'Home', path: '/' }, ...trail].map(
    (item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    }),
  ),
});

export type DefinedTermInput = { term: string; definition: string };

/**
 * A glossary page as a schema.org `DefinedTermSet`. Each term gets a stable
 * `@id` on the page (its heading's anchor), so an answer engine can cite the
 * one definition rather than the page. Only emit terms the page shows.
 */
export const buildDefinedTermSetJsonLd = (
  path: string,
  name: string,
  terms: (DefinedTermInput & { anchor: string })[],
) => ({
  '@context': 'https://schema.org',
  '@type': 'DefinedTermSet',
  '@id': `${absoluteUrl(path)}#terms`,
  name,
  url: absoluteUrl(path),
  hasDefinedTerm: terms.map(({ term, definition, anchor }) => ({
    '@type': 'DefinedTerm',
    '@id': `${absoluteUrl(path)}#${anchor}`,
    name: term,
    description: definition,
    inDefinedTermSet: `${absoluteUrl(path)}#terms`,
  })),
});

/** The about page as a schema.org `ProfilePage` whose subject is the author. */
export const buildProfilePageJsonLd = (path: string) => ({
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  '@id': `${absoluteUrl(path)}#profile`,
  url: absoluteUrl(path),
  mainEntity: PERSON_NODE,
  isPartOf: { '@type': 'WebSite', '@id': `${SITE_URL}/#website` },
});

export type CollectionPageJsonLdInput = {
  name: string;
  description: string;
  /** Root-relative path of the hub. */
  path: string;
  /** The pages the hub lists, in the order it shows them. */
  items: { name: string; path: string }[];
};

/**
 * A hub page as a schema.org `CollectionPage` whose main entity is the
 * `ItemList` of the pages it shows. Only list pages the hub actually links.
 */
export const buildCollectionPageJsonLd = ({
  name,
  description,
  path,
  items,
}: CollectionPageJsonLdInput) => ({
  '@context': 'https://schema.org',
  '@type': 'CollectionPage',
  '@id': `${absoluteUrl(path)}#collection`,
  name,
  description,
  url: absoluteUrl(path),
  inLanguage: 'en',
  isPartOf: { '@type': 'WebSite', '@id': `${SITE_URL}/#website` },
  author: PERSON_NODE,
  mainEntity: {
    '@type': 'ItemList',
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.path),
    })),
  },
});
