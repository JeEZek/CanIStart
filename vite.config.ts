import { defineConfig } from 'vitest/config';

export default defineConfig({
  build: { target: 'baseline-widely-available' },
  test: { include: ['src/**/*.test.ts', 'tests/**/*.test.ts'] },
});
