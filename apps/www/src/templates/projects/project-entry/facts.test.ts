import { describe, expect, it } from 'vitest';
import { projectFacts } from './facts';

describe('projectFacts', () => {
  it('names the platforms of a program', () => {
    expect(
      projectFacts({
        stack: ['Rust', 'SBOM'],
        software: {
          operatingSystem: ['macOS', 'Linux', 'Windows'],
          license: 'https://www.gnu.org/licenses/agpl-3.0.html',
        },
      }),
    ).toBe('Rust, AGPL-3.0, for macOS, Linux, and Windows');
  });

  it('leaves out a licence it does not know', () => {
    expect(
      projectFacts({ stack: ['Go'], software: undefined, source: undefined }),
    ).toBe('Go');
  });
});
