import { defineConfig } from '@playwright/test';

/**
 * Browser E2E for the MindsEYE web command centre.
 * Prerequisites: API on :4200 and web dev server on :3000
 * (or set BASE_URL / WEB_URL env vars).
 * Browsers: `npx playwright install chromium`
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: process.env.WEB_URL ?? 'http://localhost:3000',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { browserName: 'chromium' } }],
});
