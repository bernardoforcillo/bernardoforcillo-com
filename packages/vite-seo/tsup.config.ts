import { rm } from 'node:fs/promises';
import { type Options, defineConfig } from 'tsup';

const shared: Options = {
  format: ['esm'],
  dts: true,
  external: [
    'vite',
    '@tanstack/react-router',
    'react',
    'react-dom',
    './schema/index.js',
  ],
};

export default defineConfig(async (): Promise<Options[]> => {
  // Here and not with `clean`: the two builds run at the same time, and each
  // would delete what the other wrote.
  await rm('dist', { recursive: true, force: true });
  return [
    {
      ...shared,
      entry: {
        // Built on its own and kept external above: bundled into index.d.ts,
        // the `Schema` namespace would be declared as values instead of types.
        'schema/index': 'src/schema/index.ts',
        index: 'src/index.ts',
      },
    },
    // Apart from the root: built together, index.d.ts imports the types it
    // shares with these from a file that needs `vite`, an optional peer.
    {
      ...shared,
      entry: {
        vite: 'src/plugin/index.ts',
        tanstack: 'src/tanstack/index.ts',
        'tanstack.browser': 'src/tanstack/browser.ts',
        'bin/cli': 'src/bin/cli.ts',
      },
    },
  ];
});
