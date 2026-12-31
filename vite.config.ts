import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: {
    target: 'baseline-widely-available',
    // The browser gets the code without its comments, so the licences of the packages have a file of their own.
    license: { fileName: 'licences.md' },
  },
  test: { include: ['src/**/*.test.ts', 'tests/**/*.test.ts'] },
});
