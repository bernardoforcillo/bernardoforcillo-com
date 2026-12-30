/** The JSON-LD a page lacks, linked by `@id` to what it has. */
import { ARTICLE_TYPES } from '../check/rich-results';
import { type JsonNode, present, readGraph } from '../check/rules/nodes';
import { absolute, documentUrl } from '../check/rules/resolve';
import {
  type Site,
  type SitePage,
  keyPolicy,
  ownPath,
  pageUrl,
} from '../core/site';
import { isLastmod } from '../manifest/collect';
import { normalizePath } from '../manifest/path';
import { canonicalUrl } from './head';
import { stripSiteName } from './html';
import type { Addition, CompleteKind, CompleteOptions } from './types';

type JsonLdNode = Record<string, unknown>;

const PAGE_TYPES = [
  'WebPage',
  'AboutPage',
  'CollectionPage',
  'ContactPage',
  'FAQPage',
  'ItemPage',
  'ProfilePage',
  'SearchResultsPage',
];

/** `node` without the properties that have no value. */
const compact = (node: JsonLdNode): JsonLdNode =>
  Object.fromEntries(
    Object.entries(node).filter(([, value]) => value !== undefined),
  );

/** A list, or undefined when it says nothing. */
const filled = (items?: string[]) => (items?.length ? items : undefined);

/** `path` and its ancestors from `/` down, in the form of the page keys. */
function trail(site: Site, path: string): string[] {
  const segments = path.split('/').filter(Boolean);
  return [
    '/',
    ...segments.map((_, i) => segments.slice(0, i + 1).join('/')),
  ].map((p) => normalizePath(p, keyPolicy(site.trailingSlash)));
}

/** The breadcrumbs of the page, if each of its ancestors is a page too. */
function crumbsOf(
  site: Site,
  page: SitePage,
  siteName?: string,
): JsonLdNode[] | undefined {
  if (page.path === '/') return undefined;
  const pages = trail(site, page.path).map((path) => site.byPath.get(path));
  if (!pages.every((p): p is SitePage => p !== undefined && !p.notFound))
    return undefined;
  return pages.map((p, i) =>
    compact({
      '@type': 'ListItem',
      position: i + 1,
      name: stripSiteName(p.title ?? p.path, siteName),
      item: p === page ? undefined : pageUrl(site, p.path),
    }),
  );
}

export function graphBlock(
  site: Site,
  page: SitePage,
  opts: CompleteOptions,
): { graph?: JsonLdNode[]; added: Addition[]; notices: string[] } {
  const { kinds, site: identity } = opts;
  const { nodes } = readGraph(page);
  const base = documentUrl(site, page);
  const root = pageUrl(site, '/');
  const url = canonicalUrl(site, page);

  /** The `@id` of a node as written, and as a URL. */
  const idOf = (node: JsonNode) => {
    const id = node.props['@id'];
    return typeof id === 'string' ? id : undefined;
  };
  const urlOf = (node: JsonNode) => absolute(idOf(node) ?? '', base);

  /**
   * The node of the graph with the id `wanted`, or one that `matches`: the id
   * to reference it by, if any, and whether it is to be added as `wanted`. A
   * mere mention keeps a node from being added, but is referenced only when it
   * is `ours`: it may be of another page or site.
   */
  const entity = (
    kind: CompleteKind,
    wanted: string,
    matches: (node: JsonNode) => boolean,
    ours: (node: JsonNode) => boolean = () => true,
  ): { id?: string; add: boolean } => {
    // `wanted` may be a canonical as the author wrote it.
    const target = absolute(wanted, base);
    const is = (node: JsonNode) => idOf(node) && urlOf(node) === target;
    const found = nodes.filter((node) => is(node) || matches(node));
    if (!found.length) return { id: wanted, add: kinds[kind] };
    const known = found.filter((node) => idOf(node) !== undefined);
    const best =
      known.find((node) => is(node) || ours(node)) ??
      known.find((node) => node.primary);
    return { id: best && idOf(best), add: false };
  };
  const ref = (to: { id?: string; add: boolean } | undefined) =>
    to?.id !== undefined && (to.add || nodes.some((n) => idOf(n) === to.id))
      ? { '@id': to.id }
      : undefined;
  const typed = (types: string[]) => (node: JsonNode) =>
    node.types.some((type) => types.includes(type));
  const named = (types: string[], name: string) => (node: JsonNode) =>
    typed(types)(node) && node.props.name === name;
  const onSite = (node: JsonNode) =>
    ownPath(site, urlOf(node), page.path) !== undefined;
  const ofPage = (node: JsonNode) =>
    ownPath(site, urlOf(node), page.path) === page.path;

  const website =
    identity && entity('graph', `${root}#website`, typed(['WebSite']), onSite);
  const type = identity?.type ?? 'Organization';
  const publisher =
    identity &&
    entity(
      'graph',
      `${root}#${type.toLowerCase()}`,
      named(['Person', 'Organization'], identity.name),
    );
  const person = identity?.author;
  const author = person
    ? entity('graph', `${root}#author`, named(['Person'], person.name))
    : type === 'Person'
      ? publisher
      : undefined;
  const webpage = entity('graph', url, typed(PAGE_TYPES), ofPage);
  const breadcrumb = entity(
    'breadcrumbs',
    `${url.replace(/#.*$/, '')}#breadcrumb`,
    typed(['BreadcrumbList']),
    ofPage,
  );
  const crumbs = breadcrumb.add
    ? crumbsOf(site, page, identity?.name)
    : undefined;
  if (!crumbs) breadcrumb.add = false;

  const graph: JsonLdNode[] = [];
  const added: Addition[] = [];
  const notices = new Set<string>();
  const report = (kind: CompleteKind, detail: string) =>
    added.push({ page: page.path, kind, detail });

  if (identity && website?.add)
    graph.push({
      '@type': 'WebSite',
      '@id': website.id,
      url: root,
      name: identity.name,
      publisher: ref(publisher),
    });
  if (identity && publisher?.add)
    graph.push({
      '@type': type,
      '@id': publisher.id,
      name: identity.name,
      url: root,
      logo:
        identity.logo === undefined
          ? undefined
          : absolute(identity.logo, new URL(site.origin)),
      sameAs: filled(identity.sameAs),
    });
  if (person && author?.add)
    graph.push({
      '@type': 'Person',
      '@id': author.id,
      name: person.name,
      url: person.url,
      sameAs: filled(person.sameAs),
    });
  if (webpage.add)
    graph.push({
      '@type': 'WebPage',
      '@id': webpage.id,
      url,
      name: page.title,
      description: page.description,
      inLanguage: page.lang,
      isPartOf: ref(website),
      breadcrumb: ref(breadcrumb),
    });
  if (graph.length)
    report('graph', graph.map((node) => node['@type']).join(', '));

  /** The article the page is about, when it is clear which one that is. */
  const article = (): JsonNode | undefined => {
    const skip = (why: string) => {
      notices.add(`fields skipped on ${page.path}: ${why}`);
      return false;
    };
    const articles = nodes
      .filter((node) => node.primary && typed(ARTICLE_TYPES)(node))
      .filter((node) => idOf(node) !== undefined || skip('node without @id'))
      .filter(
        (node) => !onSite(node) || ofPage(node) || skip('node of another page'),
      );
    // The title and dates of the page are not those of each of them.
    if (articles.length > 1) skip(`${articles.length} articles`);
    return articles.length === 1 ? articles[0] : undefined;
  };
  const node = kinds.fields ? article() : undefined;
  if (node) {
    const { og, title, datetime } = page;
    const id = idOf(node);
    const fields = Object.entries({
      headline: title && stripSiteName(title, identity?.name),
      description: page.description,
      image: og['og:image'],
      datePublished:
        og['article:published_time'] ??
        // A <time> may also hold a duration or a time of day.
        (datetime && isLastmod(datetime) ? datetime : undefined),
      dateModified: og['article:modified_time'],
      mainEntityOfPage: webpage.id === id ? undefined : ref(webpage),
      author: ref(author),
    }).filter(
      ([key, value]) => value !== undefined && !present(node.props[key]),
    );
    if (fields.length) {
      graph.push({ '@id': id, ...Object.fromEntries(fields) });
      report('fields', fields.map(([key]) => key).join(', '));
    }
  }

  if (crumbs) {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': breadcrumb.id,
      itemListElement: crumbs,
    });
    report('breadcrumbs', crumbs.map((crumb) => crumb.name).join(' > '));
  }
  return {
    ...(graph.length > 0 && { graph: graph.map(compact) }),
    added,
    notices: [...notices],
  };
}
