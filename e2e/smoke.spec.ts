import { expect, test } from 'playwright/test';

import { UI_URL } from './helpers/urls.js';

test('existing cockpit still loads', async ({ page }) => {
  await page.goto(UI_URL);

  await expect(page.getByRole('heading', { name: /multi-tenant agent runtime poc/i })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'tenant-a' })).toBeVisible();
  await expect(page.getByRole('button', { name: /runs \/ cockpit/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /agents/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /start agent run/i })).toBeVisible();
  await expect(page.getByText(/api status: online/i)).toBeVisible({ timeout: 10_000 });
});
