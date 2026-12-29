import type { Site } from '../core/site';

export type Severity = 'error' | 'warning';

export type Finding = {
  rule: string;
  severity: Severity;
  /** The path of the page; absent when the finding is about the site. */
  page?: string;
  message: string;
  /** The source the rule comes from. */
  docs: string;
};

export type Rule = {
  id: string;
  severity: Severity;
  docs: string;
  check(
    site: Site,
    config: ResolvedConfig,
  ): (Omit<Finding, 'severity' | 'rule' | 'docs'> & {
    /** A source closer to this finding than the rule's. */
    docs?: string;
  })[];
};

export type CheckConfig = {
  rules?: Record<string, Severity | 'off'>;
  titleMaxLength?: number;
  thinWords?: number;
  /**
   * Path prefixes, matched by whole segments, that are not reported as broken
   * or redirected targets: what the server answers and the build does not hold.
   */
  ignore?: string[];
};

export type ResolvedConfig = Required<Omit<CheckConfig, 'rules'>> & {
  rules: Record<string, Severity | 'off'>;
};

export type Report = {
  findings: Finding[];
  /** Ascending by score, then by path. */
  scores: { page: string; score: number }[];
  errors: number;
  warnings: number;
};
