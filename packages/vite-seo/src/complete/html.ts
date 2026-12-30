/** Editing HTML as text: what is already there stays byte for byte. */

/**
 * What may hold a `</head>` that does not end the head (comments, raw text and
 * the attributes of tags), and the tags that matter.
 */
const TOKEN =
  /<!--[\s\S]*?(?:-->|$)|<(script|style|title|noscript)(?=[\s/>])[\s\S]*?<\/\1\s*>|<(\/?[a-z][^\s/>]*)(?=[\s/>])(?:[^<>=]|=(?!\s*["'])|=\s*"[^"]*"|=\s*'[^']*')*>/gi;

/**
 * `html` with `fragment` at the end of its head; undefined when it has no
 * `</head>`.
 */
export function insertHead(html: string, fragment: string): string | undefined {
  let templates = 0;
  for (const token of html.matchAll(TOKEN)) {
    const tag = token[2]?.toLowerCase();
    if (tag === 'template') templates++;
    else if (tag === '/template') templates--;
    else if (templates > 0) continue;
    else if (tag === 'body') return undefined;
    else if (tag === '/head')
      return html.slice(0, token.index) + fragment + html.slice(token.index);
  }
  return undefined;
}

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '"': '&quot;',
  '<': '&lt;',
  '>': '&gt;',
};

/** `value` for a double-quoted attribute. */
export const escapeAttr = (value: string): string =>
  value.replace(/[&"<>]/g, (char) => ESCAPES[char] ?? char);

/** `title` without the site name at its end, as in "Blog | Example". */
export function stripSiteName(title: string, name?: string): string {
  if (!name) return title;
  const suffix = ['|', '-', '–', '—']
    .map((separator) => ` ${separator} ${name}`)
    .find((end) => title.endsWith(end));
  return suffix ? title.slice(0, -suffix.length) : title;
}
