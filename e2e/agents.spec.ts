import { expect, test } from 'playwright/test';

import { API_URL, UI_URL } from './helpers/urls.js';
import { tenantA, uniqueName } from './helpers/testData.js';

test('agent registry UI creates, shows details, and archives an agent', async ({ page }) => {
  const name = uniqueName('Lease Agent E2E');

  await page.goto(UI_URL);
  await page.getByRole('button', { name: /^agents$/i }).click();
  await page.getByLabel('Agent name').fill(name);
  await page.getByLabel('Agent type').selectOption('lease');
  await page.getByLabel('Agent description').fill('Created by Playwright smoke test');
  await page.getByRole('button', { name: /create agent/i }).click();

  await expect(page.getByRole('button', { name: new RegExp(name) })).toBeVisible();
  await expect(page.getByRole('button', { name: new RegExp(`${name}.*lease.*unknown`, 'i') })).toBeVisible();

  await page.getByRole('button', { name: new RegExp(name) }).click();
  await expect(page.getByText('Created by Playwright smoke test')).toBeVisible();

  await page.getByRole('button', { name: /archive agent/i }).click();
  await expect(page.getByRole('button', { name: new RegExp(name) })).toHaveCount(0);
});

test('reported agent status is reflected by UI polling', async ({ page, request }) => {
  const name = uniqueName('Lease Agent Status E2E');

  const createdResponse = await request.post(`${API_URL}/api/tenants/${tenantA}/agents`, {
    data: {
      name,
      type: 'lease',
      description: 'Created by Playwright status smoke test',
    },
  });
  await expect(createdResponse).toBeOK();
  const created = (await createdResponse.json()) as { id: string };

  await page.goto(UI_URL);
  await page.getByRole('button', { name: /^agents$/i }).click();
  await expect(page.getByRole('button', { name: new RegExp(`${name}.*unknown`, 'i') })).toBeVisible();

  await request.post(`${API_URL}/api/internal/tenants/${tenantA}/agents/${created.id}/status`, {
    data: {
      status: 'running',
      message: 'E2E heartbeat',
    },
  });

  await expect(page.getByRole('button', { name: new RegExp(`${name}.*running`, 'i') })).toBeVisible({
    timeout: 7_000,
  });

  await request.post(`${API_URL}/api/internal/tenants/${tenantA}/agents/${created.id}/status`, {
    data: {
      status: 'idle',
      message: 'E2E heartbeat idle',
    },
  });

  await expect(page.getByRole('button', { name: new RegExp(`${name}.*idle`, 'i') })).toBeVisible({ timeout: 7_000 });
});
