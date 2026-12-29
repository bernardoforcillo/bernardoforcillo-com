/** JSON-LD: that it parses, names real types and is complete. */
import type { Site, SitePage } from '../../core/site';
import { hostKey } from '../../manifest/hosts';
import { TYPE_NAMES } from '../../schema/generated/vocab';
import { ARTICLE_TYPES, RICH_RESULTS } from '../rich-results';
import type { Rule, Severity } from '../types';
import {
  type Graph,
  type JsonNode,
  list,
  present,
  readGraph,
  resolve,
} from './nodes';
import { indexable } from './subjects';

const INTRO =
  'https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data';

/** schema.org's data types are not among its classes. */
const KNOWN = new Set([
  ...TYPE_NAMES,
  ...'Boolean CssSelectorType Date DateTime Float Integer Number PronounceableText Text Time URL XPathType'.split(
    ' ',
  ),
]);

/** A reference under these names a URL, which needs no node. */
const LINKS = new Set(['item', 'mainEntityOfPage', 'sameAs', 'url']);

type Issue = { message: string; docs?: string };

/** A rule that reports each distinct issue of an indexable page once. */
const rule = (
  id: string,
  severity: Severity,
  issues: (graph: Graph, page: SitePage) => Issue[],
): Rule => ({
  id,
  severity,
  docs: INTRO,
  check: (site) =>
    indexable(site).flatMap((page) => {
      const found = new Map(
        issues(readGraph(page), page).map((i) => [i.message, i]),
      );
      return [...found.values()].map((i) => ({ page: page.path, ...i }));
    }),
});

const missing = (type: string, property: string, rich: string): Issue => ({
  message: `${type} is missing ${
    property.includes('|')
      ? `one of ${property.split('|').join(', ')}`
      : property
  }`,
  docs: RICH_RESULTS[rich]?.docs,
});

const has = (props: Record<string, unknown>, property: string) =>
  property.split('|').some((name) => present(props[name]));

function questionIssues(graph: Graph, faq: JsonNode): Issue[] {
  return list(faq.props.mainEntity).flatMap((value) => {
    const question = resolve(graph, value);
    if (!question) return [];
    const issues: Issue[] = [];
    if (!present(question.name))
      issues.push(missing('Question', 'name', 'FAQPage'));
    const answers = list(question.acceptedAnswer);
    if (!answers.some((a) => present(resolve(graph, a)?.text)))
      issues.push(missing('Question', 'acceptedAnswer.text', 'FAQPage'));
    return issues;
  });
}

function breadcrumbIssues(graph: Graph, crumbs: JsonNode): Issue[] {
  const items = list(crumbs.props.itemListElement).flatMap<
    Record<string, unknown>
  >((value) => resolve(graph, value) ?? []);
  // The last is the one of the highest position, however they are written.
  const last = items.reduce<Record<string, unknown> | undefined>(
    (top, item) =>
      !top || !(Number(item.position) < Number(top.position)) ? item : top,
    undefined,
  );
  return items.flatMap((item) => {
    const lacks: string[] = [];
    if (!present(item.position)) lacks.push('position');
    if (!present(item.name) && !present(resolve(graph, item.item)?.name))
      lacks.push('name');
    if (item !== last && !present(item.item)) lacks.push('item');
    return lacks.map((p) => missing('ListItem', p, 'BreadcrumbList'));
  });
}

function requiredIssues(graph: Graph): Issue[] {
  return graph.nodes.flatMap((node) =>
    node.types.flatMap((type) => {
      // A product mentioned by another node is no product result.
      if (type === 'Product' && !node.primary) return [];
      const issues = (RICH_RESULTS[type]?.required ?? [])
        .filter((property) => !has(node.props, property))
        .map((property) => missing(type, property, type));
      if (type === 'FAQPage') issues.push(...questionIssues(graph, node));
      if (type === 'BreadcrumbList')
        issues.push(...breadcrumbIssues(graph, node));
      return issues;
    }),
  );
}

function recommendedIssues(graph: Graph): Issue[] {
  return graph.nodes
    .filter((node) => node.primary)
    .flatMap((node) => {
      // One finding per property, however many Article types the node has.
      const type = node.types.find((t) => ARTICLE_TYPES.includes(t));
      if (!type) return [];
      // article-no-author and article-no-date own these two facts.
      const undated = !has(node.props, 'datePublished|dateModified');
      return (RICH_RESULTS[type]?.recommended ?? [])
        .filter((property) => !has(node.props, property))
        .filter((property) => property !== 'author')
        .filter((property) => !(undated && property.startsWith('date')))
        .map((property) => missing(type, property, type));
    });
}

/** The URL that relative `@id`s of `page` are resolved against. */
function documentUrl(site: Site, page: SitePage): URL {
  const url = new URL(site.origin + encodeURI(site.base + page.path));
  return page.base ? new URL(page.base, url) : url;
}

function absolute(id: string, base: URL): string {
  try {
    return new URL(id, base).href;
  } catch {
    return id;
  }
}

/** Every `@id` a node of the site has, on whichever page. */
const definedIds = (site: Site): Set<string> =>
  new Set(
    site.pages.flatMap((page) => {
      const base = documentUrl(site, page);
      return [...readGraph(page).byId.keys()].map((id) => absolute(id, base));
    }),
  );

/** References of an indexable page to a node no page of the site has. */
const danglingId: Rule = {
  id: 'jsonld-dangling-id',
  severity: 'warning',
  docs: INTRO,
  check: (site) => {
    // Once for the site, not once for every page.
    const defined = definedIds(site);
    const { host } = new URL(site.origin);
    const aliases = site.aliasHosts.map(hostKey);
    return indexable(site).flatMap((page) => {
      const base = documentUrl(site, page);
      const ids = readGraph(page)
        .references.filter(({ id, key }) => {
          if (LINKS.has(key) || defined.has(absolute(id, base))) return false;
          // An identifier of another site is not this one's to define.
          if (!URL.canParse(id)) return true;
          const url = new URL(id);
          return (
            (url.host === host || aliases.includes(hostKey(url.hostname))) &&
            `${url.pathname}/`.startsWith(`${site.base}/`)
          );
        })
        .map(({ id }) => id);
      return [...new Set(ids)].map((id) => ({
        page: page.path,
        message: `no node on the site has the @id "${id}"`,
      }));
    });
  },
};

export const structuredRules: Rule[] = [
  rule('jsonld-invalid', 'error', (_, page) =>
    page.jsonLd.flatMap((block) =>
      block.error === undefined
        ? []
        : [{ message: `invalid JSON-LD: ${block.error}` }],
    ),
  ),
  rule('jsonld-unknown-type', 'warning', (graph) =>
    graph.nodes
      .flatMap((node) => node.types)
      // A ":" makes a prefixed name or an IRI of another vocabulary.
      .filter((type) => !type.includes(':') && !KNOWN.has(type))
      .map((type) => ({ message: `unknown schema.org type "${type}"` })),
  ),
  rule('jsonld-required', 'warning', requiredIssues),
  rule('jsonld-recommended', 'warning', recommendedIssues),
  danglingId,
];
