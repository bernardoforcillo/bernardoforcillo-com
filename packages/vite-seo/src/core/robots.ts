/**
 * robots.txt as Google reads it:
 * https://developers.google.com/search/docs/crawling-indexing/robots/robots_txt
 */
export type Robots = {
  groups: { agents: string[]; allow: string[]; disallow: string[] }[];
  sitemaps: string[];
};

export function parseRobots(text: string): Robots {
  const robots: Robots = { groups: [], sitemaps: [] };
  let group: Robots['groups'][number] | undefined;
  // True while the lines read are the user-agent lines that open a group.
  let opening = false;
  for (const line of text.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)) {
    const match = /^\s*([A-Za-z-]+)\s*:(.*)$/.exec(line.replace(/#.*/, ''));
    if (!match) continue;
    const [, field = '', rest = ''] = match;
    const key = field.toLowerCase();
    const value = rest.trim();
    if (key === 'sitemap') {
      if (value) robots.sitemaps.push(value);
    } else if (key === 'user-agent') {
      if (!opening) {
        group = { agents: [], allow: [], disallow: [] };
        robots.groups.push(group);
        opening = true;
      }
      group?.agents.push(value);
    } else if (key === 'allow' || key === 'disallow') {
      // An empty value restricts nothing, but still closes the agent list.
      opening = false;
      if (value) group?.[key].push(value);
    }
  }
  return robots;
}

/** The product token of a user-agent value: "GPTBot/1.0" is "gptbot". */
const token = (agent: string) =>
  agent.startsWith('*')
    ? '*'
    : (/^[A-Za-z_-]*/.exec(agent)?.[0] ?? '').toLowerCase();

/** The same form for a path and for a rule, encoded or not. */
const encode = (path: string) =>
  path
    .replace(/\P{ASCII}+/gu, (chars) => encodeURIComponent(chars))
    .replace(/%[0-9a-f]{2}/gi, (octet) => octet.toUpperCase());

/** A rule matches a prefix of the path; `*` is any run, a final `$` the end. */
function matches(rule: string, path: string): boolean {
  const anchored = rule.endsWith('$');
  const [first = '', ...rest] = (anchored ? rule.slice(0, -1) : rule).split(
    '*',
  );
  if (!path.startsWith(first)) return false;
  let at = first.length;
  const last = anchored ? rest.pop() : undefined;
  for (const part of rest) {
    const found = path.indexOf(part, at);
    if (found < 0) return false;
    at = found + part.length;
  }
  if (!anchored) return true;
  if (last === undefined) return at === path.length;
  return path.length - last.length >= at && path.endsWith(last);
}

export function isAllowed(
  robots: Robots,
  agent: string,
  path: string,
): boolean {
  const name = token(agent);
  // Google's other crawlers (Googlebot-News) fall back to the Googlebot group.
  const names = name.startsWith('googlebot-')
    ? [name, 'googlebot', '*']
    : [name, '*'];
  let groups: Robots['groups'] = [];
  for (const candidate of names) {
    groups = robots.groups.filter((g) =>
      g.agents.some((a) => token(a) === candidate),
    );
    if (groups.length) break;
  }
  const target = encode(path);
  const longest = (rules: string[]) =>
    Math.max(
      -1,
      ...rules
        .map(encode)
        .filter((rule) => matches(rule, target))
        .map((rule) => rule.length),
    );
  return (
    longest(groups.flatMap((g) => g.allow)) >=
    longest(groups.flatMap((g) => g.disallow))
  );
}
