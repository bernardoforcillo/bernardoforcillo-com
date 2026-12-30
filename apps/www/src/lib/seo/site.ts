export const SITE_URL = 'https://bernardoforcillo.com';
export const SITE_NAME = 'Bernardo Forcillo';
export const SITE_DESCRIPTION =
  'Building technologies for innovators, professionals and enthusiasts.';
export const AUTHOR_NAME = 'Bernardo Forcillo';
export const AUTHOR_URL = `${SITE_URL}/`;
export const AUTHOR_JOB_TITLE = 'Software Engineer';
/** Who the author is, in the same words wherever the site describes them. */
export const AUTHOR_DESCRIPTION =
  'Bernardo Forcillo is a software engineer building technologies for innovators, professionals and enthusiasts.';
export const TWITTER_CREATOR = '@bernforcillo';
export const CONTACT_EMAIL = 'me@bernardoforcillo.com';

/**
 * Profiles that identify the author, for `sameAs` wherever the person appears.
 * One per service, and external only: the site is the person's `url`. The
 * Facebook one is the account that Wikidata lists.
 */
export const AUTHOR_SAME_AS = [
  'https://www.linkedin.com/in/bernardoforcillo/',
  'https://github.com/bernardoforcillo',
  'https://orcid.org/0000-0003-3536-0244',
  'https://www.wikidata.org/wiki/Q111416328',
  'https://g.co/kgs/vQk8YD',
  'https://x.com/bernforcillo',
  'https://www.instagram.com/bernardoforcillo',
  'https://www.facebook.com/bforcillo',
  'https://www.youtube.com/channel/UClKcECSWHukazKYnN5tTjSQ',
];

/**
 * The topics the author writes on, for `knowsAbout`. Answer engines use it to
 * judge whether a page's author is a credible source on its subject, so it
 * lists what the articles cover and nothing else.
 */
export const AUTHOR_KNOWS_ABOUT = [
  'Cyber Resilience Act',
  'Product cybersecurity',
  'Secure software development',
  'Software bill of materials',
  'Hardware bill of materials',
  'Vulnerability handling',
  'Radio Equipment Directive',
  'Machinery Regulation',
  'Product Liability Directive',
  'Connected products',
  'Embedded systems',
];

export const SITE_KEYWORDS = [
  'React',
  'Golang',
  'Next.js',
  'Flutter',
  'Bernardo',
  'Forcillo',
  'Freelancer',
  'TypeScript',
  'Software Development',
];

/** Next's `title.template`. The leading space is intentional and original. */
export const TITLE_TEMPLATE = ' %s - Bernardo Forcillo';
/** Next's `title.default`, inherited by every page that declares no title. */
export const TITLE_DEFAULT = 'Bernardo Forcillo';
/** Next's `title.absolute`, used by the home page only. */
export const TITLE_ABSOLUTE = 'Bernardo Forcillo - A Polymath Product Builder';
