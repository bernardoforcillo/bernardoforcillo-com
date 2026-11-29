import { describe, expect, it } from 'vitest';
import { extractDefinedTerms } from './glossary';

describe('extractDefinedTerms', () => {
  it('takes each h3 outside closing sections, with its first paragraph', () => {
    const markdown = [
      '## Terms',
      '### Support period',
      '',
      'The time during which **vulnerabilities** are handled.',
      '',
      'More detail that is not the definition.',
      '### Steward',
      'A legal person that supports [open source](https://a.example).',
      '```text',
      '### not a heading',
      '```',
      '## Frequently asked questions',
      '### Is this a term?',
      'No.',
    ].join('\n');
    expect(extractDefinedTerms(markdown)).toEqual([
      {
        term: 'Support period',
        definition: 'The time during which vulnerabilities are handled.',
        anchor: 'support-period',
      },
      {
        term: 'Steward',
        definition: 'A legal person that supports open source.',
        anchor: 'steward',
      },
    ]);
  });
});
