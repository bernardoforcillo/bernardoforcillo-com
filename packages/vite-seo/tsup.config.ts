import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    // Built on its own and kept external below: bundled into index.d.ts, the
    // `Schema` namespace would be declared as values instead of types.
    'schema/index': 'src/schema/index.ts',
    index: 'src/index.ts',
    vite: 'src/plugin/index.ts',
    tanstack: 'src/tanstack/index.ts',
    'tanstack.browser': 'src/tanstack/browser.ts',
    'bin/cli': 'src/bin/cli.ts',
  },
  format: ['esm'],
  dts: true,
  clean: true,
  external: [
    'vite',
    '@tanstack/react-router',
    'react',
    'react-dom',
    './schema/index.js',
  ],
});
