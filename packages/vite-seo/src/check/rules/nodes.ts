/** The JSON-LD of a page as nodes, over all its blocks. */
import type { Page } from '../../core/page';

export type JsonNode = {
  types: string[];
  props: Record<string, unknown>;
  /**
   * What the page is about: a top-level node or a `mainEntity`. A node nested
   * elsewhere (a citation, a listed or reviewed thing) may be a mere mention.
   */
  primary: boolean;
};

/** An object holding only `@id`, and the property it is the value of. */
export type Reference = { id: string; key: string };

export type Graph = {
  /** The nodes, those of one `@id` merged. */
  nodes: JsonNode[];
  byId: Map<string, JsonNode>;
  references: Reference[];
};

export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** A value as the list it stands for. */
export const list = (value: unknown): unknown[] =>
  value === undefined || value === null
    ? []
    : Array.isArray(value)
      ? value
      : [value];

/** Whether a property says something. */
export const present = (value: unknown): boolean =>
  list(value).some((item) => item !== '' && item !== null);

/** The graphs read so far, by the JSON-LD blocks they were read from. */
const graphs = new WeakMap<Page['jsonLd'], Graph>();

/** The JSON-LD graph of the page, read once per page. */
export function readGraph(page: Pick<Page, 'jsonLd'>): Graph {
  let graph = graphs.get(page.jsonLd);
  if (!graph) {
    graph = buildGraph(page);
    graphs.set(page.jsonLd, graph);
  }
  return graph;
}

function buildGraph(page: Pick<Page, 'jsonLd'>): Graph {
  const graph: Graph = { nodes: [], byId: new Map(), references: [] };

  const walk = (value: unknown, key: string, primary: boolean) => {
    if (Array.isArray(value)) {
      for (const item of value) walk(item, key, primary);
      return;
    }
    // A typed value ({"@value", "@type"}) is a literal, not a node.
    if (!isObject(value) || '@value' in value) return;
    const keys = Object.keys(value).filter((k) => k !== '@context');
    const id = typeof value['@id'] === 'string' ? value['@id'] : undefined;
    if (id !== undefined && keys.length === 1) {
      graph.references.push({ id, key });
      return;
    }
    let node = id === undefined ? undefined : graph.byId.get(id);
    if (!node) {
      node = { types: [], props: {}, primary: false };
      graph.nodes.push(node);
      if (id !== undefined) graph.byId.set(id, node);
    }
    node.primary ||= primary;
    for (const type of list(value['@type']))
      if (typeof type === 'string' && !node.types.includes(type))
        node.types.push(type);
    for (const k of keys) {
      if (!present(node.props[k])) node.props[k] = value[k];
      walk(value[k], k, primary && (k === '@graph' || k === 'mainEntity'));
    }
  };

  for (const block of page.jsonLd) walk(block.value, '', true);
  return graph;
}

/** The properties of `value`, following it if it is a reference. */
export function resolve(
  graph: Graph,
  value: unknown,
): Record<string, unknown> | undefined {
  if (!isObject(value)) return undefined;
  const id = value['@id'];
  return (typeof id === 'string' && graph.byId.get(id)?.props) || value;
}
