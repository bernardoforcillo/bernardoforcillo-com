type Facts = {
  stack: readonly string[];
  source?: { language: string; version: string; license: string };
  software?: { operatingSystem: readonly string[]; license: string };
};

const LICENSES: [RegExp, string][] = [
  [/agpl-3\.0/, 'AGPL-3.0'],
  [/\/mit$/, 'MIT'],
];

const list = new Intl.ListFormat('en', { type: 'conjunction' });

/** "Rust, AGPL-3.0, for macOS, Linux, and Windows", from the frontmatter. */
export const projectFacts = ({ stack, source, software }: Facts): string => {
  const url = source?.license ?? software?.license ?? '';
  const license = LICENSES.find(([pattern]) => pattern.test(url))?.[1];
  return [
    source?.language ?? stack[0],
    license,
    source ? `v${source.version}` : undefined,
    software ? `for ${list.format(software.operatingSystem)}` : undefined,
  ]
    .filter(Boolean)
    .join(', ');
};
