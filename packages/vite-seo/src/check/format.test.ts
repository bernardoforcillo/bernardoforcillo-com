import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { formatJson, formatSarif, formatText } from './format';
import { siteFixture } from './test-helpers';
import type { Finding, Report } from './types';

const finding = (
  rule: string,
  severity: Finding['severity'],
  page?: string,
  docs = `https://example.com/docs/${rule}`,
): Finding => ({
  rule,
  severity,
  ...(page !== undefined && { page }),
  message: `${rule} failed`,
  docs,
});

const report = (findings: Finding[], scores: Report['scores'] = []) => {
  const errors = findings.filter((f) => f.severity === 'error').length;
  return { findings, scores, errors, warnings: findings.length - errors };
};

const html = '<html><body><main>words</main></body></html>';
const site = (dist = 'dist') =>
  siteFixture({ '/': html, '/blog/post': html, '/404': html }, { dist });

const version = JSON.parse(
  readFileSync(join(import.meta.dirname, '../../package.json'), 'utf8'),
).version;

describe('formatText', () => {
  it('formatText ends with the summary line', () => {
    const text = formatText(
      report(
        [
          finding('all-noindex', 'error'),
          finding('link-broken', 'error', '/blog/post'),
          finding('title-missing', 'warning', '/blog/post'),
        ],
        [
          { page: '/blog/post', score: 70 },
          { page: '/', score: 100 },
        ],
      ),
    );
    const lines = text.trimEnd().split('\n');
    expect(lines.at(-1)).toBe('2 error(s), 1 warning(s)');
    expect(text.endsWith('\n')).toBe(true);
    expect(lines).toContain('error link-broken /blog/post: link-broken failed');
    expect(lines).toContain('  https://example.com/docs/link-broken');
    expect(lines).toContain('error all-noindex (site): all-noindex failed');
    expect(lines).toContain('  70 /blog/post');
    // A page with nothing wrong is not among the worst.
    expect(lines).not.toContain('  100 /');
  });

  it('lists at most `worst` pages', () => {
    const scores = ['/a', '/b', '/c'].map((page, i) => ({
      page,
      score: 50 + i,
    }));
    const lines = formatText(report([], scores), { worst: 2 }).split('\n');
    expect(lines).toContain('  50 /a');
    expect(lines).toContain('  51 /b');
    expect(lines).not.toContain('  52 /c');
  });

  it('a clean report is only the summary line', () => {
    expect(formatText(report([], [{ page: '/', score: 100 }]))).toBe(
      '0 error(s), 0 warning(s)\n',
    );
  });
});

describe('formatJson', () => {
  it('formatJson round-trips', () => {
    const value = report(
      [finding('link-broken', 'error', '/a'), finding('all-noindex', 'error')],
      [{ page: '/a', score: 75 }],
    );
    const text = formatJson(value);
    expect(text.endsWith('\n')).toBe(true);
    expect(JSON.parse(text)).toEqual(value);
  });
});

describe('formatSarif', () => {
  it('formatSarif is valid 2.1.0 shape', () => {
    const findings = [
      finding('robots-blocks-ai-search', 'warning'),
      finding('link-broken', 'error', '/blog/post'),
      finding('title-missing', 'warning', '/'),
    ];
    const sarif = JSON.parse(formatSarif(report(findings), site()));
    expect(sarif.version).toBe('2.1.0');
    expect(sarif.$schema).toBe('https://json.schemastore.org/sarif-2.1.0.json');
    const [run] = sarif.runs;
    expect(run.tool.driver.name).toBe('vite-seo');
    expect(run.tool.driver.version).toBe(version);
    expect(run.results).toHaveLength(findings.length);
    expect(run.results.map((r: { level: string }) => r.level)).toEqual([
      'warning',
      'error',
      'warning',
    ]);
    expect(run.results[1]).toMatchObject({
      ruleId: 'link-broken',
      message: { text: 'link-broken failed' },
      locations: [
        {
          physicalLocation: {
            artifactLocation: { uri: 'dist/blog/post/index.html' },
          },
        },
      ],
    });
  });

  it('formatSarif dedupes rules', () => {
    const sarif = JSON.parse(
      formatSarif(
        report([
          finding('link-broken', 'error', '/'),
          finding('link-broken', 'error', '/blog/post'),
          finding('title-missing', 'warning', '/'),
        ]),
        site(),
        [],
      ),
    );
    const { rules } = sarif.runs[0].tool.driver;
    expect(rules).toEqual([
      {
        id: 'link-broken',
        helpUri: 'https://example.com/docs/link-broken',
        defaultConfiguration: { level: 'error' },
      },
      {
        id: 'title-missing',
        helpUri: 'https://example.com/docs/title-missing',
        defaultConfiguration: { level: 'warning' },
      },
    ]);
    expect(
      sarif.runs[0].results.map((r: { ruleIndex: number }) => r.ruleIndex),
    ).toEqual([0, 0, 1]);
  });

  it('describes a rule by its definition, not its first finding', () => {
    const sarif = JSON.parse(
      formatSarif(
        report([finding('title-missing', 'error', '/', 'https::/x.test')]),
        site(),
        [
          {
            id: 'title-missing',
            severity: 'warning',
            docs: 'https://d.test',
            check: () => [],
          },
        ],
      ),
    );
    expect(sarif.runs[0].tool.driver.rules).toEqual([
      {
        id: 'title-missing',
        helpUri: 'https://d.test',
        defaultConfiguration: { level: 'warning' },
      },
    ]);
    expect(sarif.runs[0].results[0].level).toBe('error');
  });

  it('points site findings at robots.txt, sitemap.xml or the manifest', () => {
    const uris = (findings: Finding[], fromManifest = true) =>
      JSON.parse(
        formatSarif(report(findings), { ...site(), fromManifest }),
      ).runs[0].results.map(
        (r: {
          locations: {
            physicalLocation: { artifactLocation: { uri: string } };
          }[];
        }) => r.locations[0].physicalLocation.artifactLocation.uri,
      );
    expect(
      uris([
        finding('robots-blocks-ai-search', 'warning'),
        finding('sitemap-missing', 'warning'),
        finding('all-noindex', 'error'),
      ]),
    ).toEqual([
      'dist/robots.txt',
      'dist/sitemap.xml',
      'dist/site-manifest.json',
    ]);
    // Without a manifest, a site finding is about the home page.
    expect(uris([finding('no-prerendered-pages', 'warning')], false)).toEqual([
      'dist/index.html',
    ]);
  });

  it('makes uris relative to the dist when it is outside the cwd', () => {
    const outside = join(process.cwd(), '..', '..', '..', 'elsewhere', 'dist');
    const sarif = JSON.parse(
      formatSarif(
        report([finding('link-broken', 'error', '/blog/post')]),
        site(outside),
      ),
    );
    expect(
      sarif.runs[0].results[0].locations[0].physicalLocation.artifactLocation
        .uri,
    ).toBe('blog/post/index.html');
  });

  it('keeps a finding docs URL that differs from the rule', () => {
    const sarif = JSON.parse(
      formatSarif(
        report([
          finding('jsonld-required', 'warning', '/'),
          finding(
            'jsonld-required',
            'warning',
            '/blog/post',
            'https://x.test/faq',
          ),
        ]),
        site(),
        [],
      ),
    );
    const [first, second] = sarif.runs[0].results;
    expect(first.properties).toBeUndefined();
    expect(second.properties).toEqual({ docs: 'https://x.test/faq' });
  });
});
