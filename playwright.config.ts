import { defineConfig, devices } from '@playwright/test';
import { FIXTURE_PORT, PRODUCTION_PORT } from './e2e/servers.ts';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PRODUCTION_PORT}`,
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'desktop-chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-webkit', use: { ...devices['iPhone 15'] } },
  ],
  // Serves the builds: run `pnpm build` and `pnpm build:e2e` first. Tests use the production
  // build unless they set baseURL to FIXTURE_URL (e2e/servers.ts).
  // --ignore-lock keeps the servers in the foreground. Astro 7 otherwise backgrounds
  // `astro preview` when it detects an AI coding agent, and Playwright reads that as a crash.
  webServer: [
    {
      command: `pnpm --filter @tanpk-games/portal exec astro preview --port ${PRODUCTION_PORT} --ignore-lock`,
      url: `http://localhost:${PRODUCTION_PORT}`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `pnpm --filter @tanpk-games/portal preview:e2e --port ${FIXTURE_PORT} --ignore-lock`,
      url: `http://localhost:${FIXTURE_PORT}`,
      reuseExistingServer: !process.env.CI,
    },
  ],
});
