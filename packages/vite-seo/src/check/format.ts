/** The check report as text for people, and as JSON and SARIF for tools. */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Site } from '../core/site';
import { ALL_RULES, SPA } from './run';
import type { Finding, Report, Rule } from './types';

const NAME = '@bernardoforcillo/vite-seo';

export const summary = (report: Report) =>
  `${report.errors} error(s), ${report.warnings} warning(s)`;

/**
 * A line per finding with its docs URL under it, the worst-scoring pages, and
 * the summary line.
 */
export function formatText(
  report: Report,
  opts: { worst?: number } = {},
): string {
  const lines: string[] = [];
  for (const f of report.findings) {
    lines.push(`${f.severity} ${f.rule} ${f.page ?? '(site)'}: ${f.message}`);
    lines.push(`  ${f.docs}`);
  }
  const worst = report.scores
    .filter((s) => s.score < 100)
    .slice(0, opts.worst ?? 10);
  if (worst.length) {
    if (lines.length) lines.push('');
    lines.push('worst pages:');
    for (const s of worst) lines.push(`  ${s.score} ${s.page}`);
  }
  if (lines.length) lines.push('');
  lines.push(summary(report));
  return `${lines.join('\n')}\n`;
}

export function formatJson(report: Report): string {
  return `${JSON.stringify(report, null, 2)}\n`;
}

/** The version of this package, from the package.json above this module. */
function findVersion(): string {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (;;) {
    const file = join(dir, 'package.json');
    if (existsSync(file)) {
      const pkg = JSON.parse(readFileSync(file, 'utf8'));
      if (pkg.name === NAME) return String(pkg.version);
    }
    const parent = dirname(dir);
    if (parent === dir) return '0.0.0';
    dir = parent;
  }
}

let version: string | undefined;
const packageVersion = () => {
  version ??= findVersion();
  return version;
};

/** The dist file a site finding is about. */
function siteFile(finding: Finding, site: Site): string {
  if (finding.rule.includes('robots')) return 'robots.txt';
  if (finding.rule.includes('sitemap')) return 'sitemap.xml';
  if (site.fromManifest) return 'site-manifest.json';
  // Without a manifest the home page stands for the site, else the dist.
  return site.files.has('index.html') ? 'index.html' : '';
}

const posix = (path: string) => path.split(sep).join('/');

/**
 * A dist file as a SARIF uri: relative to the cwd, the repository root, when
 * the dist is inside it, else relative to the dist.
 */
function uriOf(site: Site, file: string): string {
  const dist = resolve(site.dist);
  const fromCwd = relative(process.cwd(), dist);
  const inside = !fromCwd.startsWith('..') && !isAbsolute(fromCwd);
  return posix(inside ? join(fromCwd, file) : file);
}

/**
 * The report as a SARIF 2.1.0 log of one run. Each rule is described by its
 * definition in `defined`, or else by its first finding.
 */
export function formatSarif(
  report: Report,
  site: Site,
  defined: Rule[] = [SPA, ...ALL_RULES],
): string {
  const byId = new Map(defined.map((rule) => [rule.id, rule]));
  const rules: {
    id: string;
    helpUri: string;
    defaultConfiguration: { level: Finding['severity'] };
  }[] = [];
  const index = new Map<string, number>();
  const results = report.findings.map((f) => {
    let ruleIndex = index.get(f.rule);
    if (ruleIndex === undefined) {
      ruleIndex = rules.length;
      index.set(f.rule, ruleIndex);
      const rule = byId.get(f.rule);
      rules.push({
        id: f.rule,
        helpUri: rule?.docs ?? f.docs,
        defaultConfiguration: { level: rule?.severity ?? f.severity },
      });
    }
    const page = f.page === undefined ? undefined : site.byPath.get(f.page);
    const file = page ? page.file : siteFile(f, site);
    return {
      ruleId: f.rule,
      ruleIndex,
      level: f.severity,
      message: { text: f.message },
      locations: [
        { physicalLocation: { artifactLocation: { uri: uriOf(site, file) } } },
      ],
      ...(f.docs !== rules[ruleIndex].helpUri && {
        properties: { docs: f.docs },
      }),
    };
  });
  return `${JSON.stringify(
    {
      $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
      version: '2.1.0',
      runs: [
        {
          tool: {
            driver: {
              name: 'vite-seo',
              version: packageVersion(),
              informationUri:
                'https://github.com/bernardoforcillo/bernardoforcillo-com/tree/main/packages/vite-seo',
              rules,
            },
          },
          results,
        },
      ],
    },
    null,
    2,
  )}\n`;
}
