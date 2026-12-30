const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&#x27;': "'",
  '&#x26;': '&',
  '&#x3C;': '<',
};

/** The sections of a compiled article, from its `<h2 id>` headings. */
export const articleSections = (html: string) =>
  [...html.matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map(
    ([, id = '', label = '']) => ({
      id,
      label: label
        .replace(/<[^>]+>/g, '')
        .replace(/&#?\w+;/g, (entity) => ENTITIES[entity] ?? entity),
    }),
  );
