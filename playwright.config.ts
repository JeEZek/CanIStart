import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.PORT ?? 4173);
const isOnGitHub = Boolean(process.env.CI);

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  forbidOnly: isOnGitHub,
  // The machine on GitHub has two processors, and one test alone mostly waits for its shaders.
  workers: isOnGitHub ? 2 : 1,
  // The machine on GitHub has no graphics card. The same tests pass there, only slower.
  timeout: isOnGitHub ? 120_000 : 30_000,
  expect: { timeout: isOnGitHub ? 30_000 : 5_000 },
  reporter: isOnGitHub ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://localhost:${port}`, channel: isOnGitHub ? undefined : 'chrome' },
  projects: [
    { name: 'computer', use: { viewport: { width: 1280, height: 720 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `npx vite preview --port ${port} --strictPort`,
    port,
    reuseExistingServer: false,
  },
});
