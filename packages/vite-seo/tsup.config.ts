import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    vite: 'src/plugin/index.ts',
  },
  format: ['esm'],
  // Declarations come from tsc (tsconfig.build.json): TypeScript 7 has no JS
  // compiler API, which tsup's dts bundler needs.
  dts: false,
  clean: true,
  external: ['vite', '@tanstack/react-router', 'react', 'react-dom'],
});
