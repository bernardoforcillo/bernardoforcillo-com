/** Runs the rules over a built site and scores its pages. */
import type { Site } from '../core/site';
import { RULES } from './rules';
import type {
  CheckConfig,
  Finding,
  Report,
  ResolvedConfig,
  Rule,
} from './types';

export const ALL_RULES: Rule[] = RULES;

/** What is reported, alone among page findings, for a client-only SPA. */
export const SPA: Rule = {
  id: 'no-prerendered-pages',
  severity: 'warning',
  docs: 'https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics',
  check: () => [{ message: 'no prerendered pages; page rules skipped' }],
};

/** The ids `config.rules` may set: every rule's and the SPA rule's. */
export const RULE_IDS: string[] = [SPA.id, ...ALL_RULES.map((rule) => rule.id)];

/** Whether no page has text: a client-only SPA, or a build with no page. */
export function isShell(site: Site): boolean {
  return site.pages.every((page) => page.notFound || page.wordCount === 0);
}

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export function checkSite(
  site: Site,
  rules: Rule[],
  config: CheckConfig = {},
): Report {
  const resolved: ResolvedConfig = {
    rules: config.rules ?? {},
    titleMaxLength: config.titleMaxLength ?? 70,
    thinWords: config.thinWords ?? 200,
    ignore: config.ignore ?? [],
  };
  const shell = isShell(site);

  const findings: Finding[] = [];
  for (const rule of shell ? [SPA, ...rules] : rules) {
    const severity = resolved.rules[rule.id] ?? rule.severity;
    if (severity === 'off') continue;
    for (const { page, message, docs } of rule.check(site, resolved)) {
      // A shell's pages have nothing to judge: only site findings count.
      if (shell && page !== undefined) continue;
      findings.push({
        rule: rule.id,
        severity,
        ...(page !== undefined && { page }),
        message,
        docs: docs ?? rule.docs,
      });
    }
  }
  // Site findings have no page, so they come first.
  findings.sort(
    (a, b) => compare(a.page ?? '', b.page ?? '') || compare(a.rule, b.rule),
  );

  const lost = new Map<string, number>();
  for (const f of findings)
    if (f.page !== undefined)
      lost.set(
        f.page,
        (lost.get(f.page) ?? 0) + (f.severity === 'error' ? 25 : 5),
      );
  // A shell's pages were not judged, so none has a score.
  const scores = (shell ? [] : site.pages)
    .map(({ path }) => ({
      page: path,
      score: Math.max(0, 100 - (lost.get(path) ?? 0)),
    }))
    .sort((a, b) => a.score - b.score || compare(a.page, b.page));

  const errors = findings.filter((f) => f.severity === 'error').length;
  return { findings, scores, errors, warnings: findings.length - errors };
}
