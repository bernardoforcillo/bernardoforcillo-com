import { CONTACT_EMAIL } from '~/lib/seo/site';
import type { PostGroupDefinition } from './lib';

/**
 * A blog category as a hub page: its own title and description for search,
 * an introduction that says what the category covers, and its posts grouped
 * by what a reader needs from them rather than by date.
 *
 * Every factual statement in an introduction is taken from the posts it
 * introduces; when a post's facts change, change them here too.
 */
export type CategoryHub = {
  /** Document title, before the site template is appended. */
  title: string;
  /** Meta and social description. */
  description: string;
  /** The page's <h1>. */
  heading: string;
  /** One sentence under the heading. */
  lede: string;
  /**
   * The introduction, one HTML paragraph per item. Authored in this repo and
   * rendered at build time: trusted markup, never user input.
   */
  intro: readonly string[];
  /** Posts in reading order, by group. Unlisted posts land in `rest`. */
  groups: readonly PostGroupDefinition[];
  rest: { label: string; description: string };
  /** How a post names the hub: "Part of the <guide>." */
  guide: string;
};

const mailto = (subject: string) =>
  `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;

export const CATEGORY_HUBS: Readonly<Record<string, CategoryHub>> = {
  compliance: {
    title: 'EU product compliance and the Cyber Resilience Act',
    description:
      'A guide to EU product compliance for connected-product manufacturers: the Cyber Resilience Act, the Product Liability Directive, the Data Act, NIS2 and more.',
    heading: 'EU product compliance',
    lede: 'The Cyber Resilience Act and the laws around it, for manufacturers of connected products.',
    intro: [
      'A connected product is a piece of hardware, its firmware, a mobile app and a cloud back end. Until recently the EU regulated it mostly as hardware. Between December 2024 and August 2028, eight EU laws reach it: the General Product Safety Regulation, the RED cybersecurity delegated act, the Data Act, the Cyber Resilience Act (CRA), the new Product Liability Directive, the Machinery Regulation, the AI Act and NIS2. Each comes with its own checklist, its own authority and, often, its own consultant, and all of them land on the same product and the same small leadership team.',
      'This is the hub for my articles on EU product compliance for manufacturers. The Cyber Resilience Act sits at the centre, because it is the law that links the others: its vulnerability reporting duty has applied since <strong>11 September 2026</strong>, and on <strong>11 December 2027</strong> it applies in full. Around it, the laws answer four different questions: can you sell the product, who pays when it hurts someone, who controls its data, and can your customers buy it. The same evidence feeds all four; the conclusions mostly do not transfer.',
      'Some of the dates are already behind us. The RED cybersecurity requirements have applied to radio products since 1 August 2025. New connected products placed on the market after 12 September 2026 must give users access to their data by design under the Data Act. From December 2026 the Product Liability Directive treats software as a product under strict liability, and the Machinery Regulation, which asks machines to resist corruption, applies from 20 January 2027.',
      'The articles below are grouped by what you need from them. <strong>Start here</strong> gives you the map, the scope test and the vocabulary. <strong>Requirements</strong> takes one law or one obligation at a time and says what it asks of a manufacturer. <strong>Running compliance</strong> is the operating side: the reporting rota, the budget, and one evidence base instead of one file per law. The engineering side of the CRA, from Annex I to the SBOM and the technical file, has its own hub: <a href="/blog/security">CRA security engineering</a>.',
      `I build connected products at Ganiga, and every law here lands on ours. I am not a lawyer: each article lists its sources, and its dates were checked when it was written. If you run compliance for a connected product and something here does not match what you see, <a href="${mailto('EU product compliance')}">write to me</a>.`,
    ],
    groups: [
      {
        label: 'Start here',
        description: 'The map, the scope test and the terms that decide it.',
        posts: [
          'eu-product-compliance-map',
          'does-the-cra-apply',
          'cra-glossary',
          'cra-vs-nis2',
        ],
      },
      {
        label: 'Requirements',
        description: 'One law or one obligation at a time.',
        posts: [
          'cra-product-classification',
          'cra-support-period',
          'product-liability-directive-software',
          'data-act-access-by-design',
          'machinery-regulation-cybersecurity',
          'ai-act-connected-products',
          'nis2-supplier-requirements',
        ],
      },
      {
        label: 'Running compliance',
        description: 'Operations, budget and the evidence behind every law.',
        posts: [
          'cra-operations',
          'cra-costs',
          'one-evidence-base',
          'hbom-red-machinery-cra',
        ],
      },
    ],
    rest: { label: 'More', description: 'Other posts in this category.' },
    guide: 'EU product compliance guide',
  },
  security: {
    title: 'Cyber Resilience Act security engineering guide',
    description:
      'Engineering for the Cyber Resilience Act: Annex I requirements, CRA SBOMs, secure updates, vulnerability disclosure and technical documentation, step by step.',
    heading: 'CRA security engineering',
    lede: 'The Cyber Resilience Act as engineering work: requirements, artefacts and the pipeline that produces them.',
    intro: [
      "The Cyber Resilience Act (CRA, Regulation (EU) 2024/2847) turns product security from an engineering practice into a legal obligation with a clock, a regulator and a file that must be kept for years. Since <strong>11 September 2026</strong>, a manufacturer selling a product with digital elements in the EU must report actively exploited vulnerabilities and severe incidents through ENISA's Single Reporting Platform: an early warning within 24 hours, a notification within 72 hours, then a final report. The duty already covers products shipped years before the regulation.",
      'From <strong>11 December 2027</strong>, each product also needs a risk assessment against Annex I, an SBOM, a vulnerability-handling process, a support period of at least five years and technical documentation kept for ten years, or for the support period if longer. Annex I itself is thirteen product requirements and eight vulnerability-handling duties. The rules are not the hard part. The evidence is: per release, kept for years, with a named owner.',
      '<strong>Start here</strong> covers what is already live, how Annex I becomes a set of engineering requirements, and each of those requirements in plain words. <strong>Requirements</strong> goes deep on the artefacts the law expects: the SBOM, the technical documentation of Annex VII, secure updates as ENISA describes them, coordinated vulnerability disclosure, open source, and what carries over for radio products that already meet EN 18031. <strong>How-to</strong> is step by step: generating a CRA SBOM from the command line, and adding SBOM generation and dependency scanning to GitHub Actions.',
      'The thread through all of them is that evidence should be a build output. Every release should produce its SBOM, triage decisions, test results and an updated risk assessment without anyone assembling them by hand, so the technical file stays current instead of being written once before an audit.',
      `For the legal map around the CRA, from scope and product classes to the support period, costs and the laws it meets, see the <a href="/blog/compliance">EU product compliance</a> hub. I am an engineer, not a lawyer; every article lists its sources. Corrections are welcome <a href="${mailto('CRA security engineering')}">by email</a>.`,
    ],
    groups: [
      {
        label: 'Start here',
        description: 'What is live today, and Annex I as requirements.',
        posts: [
          'cra-field-guide',
          'cra-engineering',
          'cra-annex-i-requirements',
        ],
      },
      {
        label: 'Requirements',
        description: 'The artefacts the CRA expects, one per article.',
        posts: [
          'cra-sbom-requirements',
          'cra-technical-documentation',
          'cra-secure-updates',
          'cra-vulnerability-disclosure-policy',
          'open-source-cra',
          'red-en-18031-to-cra',
        ],
      },
      {
        label: 'How-to',
        description: 'Step by step, from the command line to CI.',
        posts: ['generate-cra-sbom', 'sbom-github-actions'],
      },
    ],
    rest: { label: 'More', description: 'Other posts in this category.' },
    guide: 'CRA security engineering guide',
  },
  engineering: {
    title: 'Minimum scalable product series: building blocks',
    description:
      'Build a minimum scalable product, not a minimum viable one: a series on secure, contract-first building blocks with Protobuf and ConnectRPC.',
    heading: 'Minimum scalable product',
    lede: 'A series on building digital products as small platforms of secure, contract-first blocks.',
    intro: [
      "A minimum viable product is an experiment, and the best ones are often no code at all. When it is code, it often ships, gains users and becomes the foundation, and its shortcuts become everyone's starting point. This series is about the alternative for the first codebase you intend to keep: a <strong>minimum scalable product</strong>.",
      'A minimum scalable product keeps the feature scope just as small but builds a different thing: a small platform of a few building blocks, each a domain concept behind a clear contract. Features are assembled from blocks. Code generation, security checks and compatibility checks are built once and reused by every block, so the cost of the next feature stays roughly flat instead of rising. None of this means microservices and Kubernetes on day one. A minimum scalable product can be one binary and one database. What it may not be is a single tangle with no edges.',
      'Security belongs inside the blocks. Identity, authorization, audit and validation are blocks too, so whoever assembles a feature inherits them, and the fast path and the secure path are the same path. The contract language is Protocol Buffers and the transport is ConnectRPC, because they make a contract cheap to define, hard to break and usable from every client.',
      'The groups below follow the arc of the series, from the first blocks to a platform. <strong>Start here</strong> makes the case and shows how to find the first blocks. <strong>Contracts</strong> explains why each block needs a generated contract, and why its value compounds. <strong>Security inside the blocks</strong> covers identity and authorization, secrets and keys, the audit log, threat modelling and personal data. <strong>Delivery and lifecycle</strong> is the paved road for CI/CD, testing and updates, and <strong>Toward a platform</strong> is the point where the blocks become an internal platform, or where an inherited monolith becomes blocks. Each article ends with the same two lists: what has to be in place from the first release, and what can safely wait.',
      'For products sold in the EU this is not only good practice: the <a href="/blog/security">Cyber Resilience Act</a> turns secure by design into a legal requirement. A product built from secure blocks can trace most Annex I Part I requirements to the block that meets them, once, instead of re-proving them for every feature.',
    ],
    groups: [
      {
        label: 'Start here',
        description:
          'The case for a minimum scalable product, and its first blocks.',
        posts: ['minimum-scalable-product', 'finding-the-blocks'],
      },
      {
        label: 'Contracts',
        description: 'The contract that makes a block a block.',
        posts: ['protobuf-connect-contracts', 'compounding-value-of-contracts'],
      },
      {
        label: 'Security inside the blocks',
        description: 'What every request inherits before the handler runs.',
        posts: [
          'identity-and-authorization-block',
          'secrets-configuration-keys',
          'audit-log-observability',
          'threat-model-the-blocks',
          'data-and-privacy-block',
        ],
      },
      {
        label: 'Delivery and lifecycle',
        description: 'Shipping, testing and updating the blocks for years.',
        posts: ['paved-road', 'testing-the-blocks', 'updates-and-lifecycle'],
      },
      {
        label: 'Toward a platform',
        description:
          'When blocks become a platform, and a monolith becomes blocks.',
        posts: ['from-blocks-to-platform'],
      },
      {
        label: 'How-to',
        description: 'Hands-on builds with the same stack.',
        posts: ['go-react-connectrpc-single-binary'],
      },
    ],
    rest: { label: 'More', description: 'Other engineering posts.' },
    guide: 'minimum scalable product guide',
  },
};

export const findCategoryHub = (categorySlug: string) =>
  CATEGORY_HUBS[categorySlug];

/**
 * The hub a post belongs to, when one of the hub's groups lists it. A post
 * that only falls into the hub's `rest` group is in the category, not in the
 * guide, and does not claim to be.
 */
export const findGuideOf = (categorySlug: string, postSlug: string) => {
  const hub = CATEGORY_HUBS[categorySlug];
  return hub?.groups.some((group) => group.posts.includes(postSlug))
    ? hub
    : undefined;
};
