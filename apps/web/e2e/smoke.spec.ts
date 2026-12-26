import { test, expect } from '@playwright/test';

const EMAIL = process.env.E2E_EMAIL ?? 'admin@accra-mall.com';
const PASSWORD = process.env.E2E_PASSWORD ?? 'Dev12345!';

test.describe('command centre smoke', () => {
  test('login page renders and unauthenticated users are redirected', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
  });

  test('login → dashboard → key pages load', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel(/email/i).fill(EMAIL);
    await page.getByLabel(/password/i).fill(PASSWORD);
    await page.getByRole('button', { name: /sign in|log in/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/overview|dashboard/i).first()).toBeVisible();

    for (const route of ['facilities', 'geofences', 'analytics', 'billing', 'security']) {
      await page.goto(`/${route}`);
      await expect(page.locator('body')).not.toContainText('Failed to load', { timeout: 10_000 });
    }
  });
});
