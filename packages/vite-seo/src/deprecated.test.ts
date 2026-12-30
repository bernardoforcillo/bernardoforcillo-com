import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as current from './tanstack/seo';

const site = { title: { default: 'S', template: '%s | S' } };

describe('the 0.2 entry points of the root', () => {
  beforeEach(() => {
    vi.resetModules();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('defineSeo from the root works and warns once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { defineSeo } = await import('./index');
    expect(warn).not.toHaveBeenCalled();
    const { rootHead } = defineSeo(site);
    defineSeo(site);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]![0]).toContain(
      '@bernardoforcillo/vite-seo/tanstack',
    );
    expect(rootHead()).toEqual(current.defineSeo(site).rootHead());
  });

  it('defineSeo from the root is silent in a browser', async () => {
    vi.stubGlobal('document', {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { defineSeo } = await import('./index');
    defineSeo(site);
    expect(warn).not.toHaveBeenCalled();
  });
});
