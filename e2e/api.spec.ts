import { expect, test } from 'playwright/test';

import { API_URL } from './helpers/urls.js';
import { tenantA, tenantB, uniqueName } from './helpers/testData.js';

test('agent registry API supports tenant-scoped CRUD and status smoke checks', async ({ request }) => {
  const health = await request.get(`${API_URL}/healthcheck`);
  await expect(health).toBeOK();

  const name = uniqueName('Lease Agent API');
  const createdResponse = await request.post(`${API_URL}/api/tenants/${tenantA}/agents`, {
    data: {
      name,
      type: 'lease',
      description: 'Created by Playwright API smoke test',
    },
  });
  await expect(createdResponse).toBeOK();
  const created = (await createdResponse.json()) as { id: string; name: string };
  expect(created.name).toBe(name);

  const listResponse = await request.get(`${API_URL}/api/tenants/${tenantA}/agents`);
  await expect(listResponse).toBeOK();
  await expect
    .poll(async () => ((await listResponse.json()) as { agents: { id: string }[] }).agents)
    .toContainEqual(expect.objectContaining({ id: created.id }));

  const crossTenantResponse = await request.get(`${API_URL}/api/tenants/${tenantB}/agents/${created.id}`);
  expect(crossTenantResponse.status()).toBe(404);

  const statusResponse = await request.post(`${API_URL}/api/internal/tenants/${tenantA}/agents/${created.id}/status`, {
    data: {
      status: 'running',
      message: 'E2E heartbeat',
    },
  });
  await expect(statusResponse).toBeOK();

  const status = await request.get(`${API_URL}/api/tenants/${tenantA}/agents/${created.id}/status`);
  await expect(status).toBeOK();
  expect(await status.json()).toEqual(expect.objectContaining({ computedStatus: 'running' }));

  const archiveResponse = await request.delete(`${API_URL}/api/tenants/${tenantA}/agents/${created.id}/archive`);
  await expect(archiveResponse).toBeOK();

  const activeListResponse = await request.get(`${API_URL}/api/tenants/${tenantA}/agents`);
  await expect(activeListResponse).toBeOK();
  const activeList = (await activeListResponse.json()) as { agents: { id: string }[] };
  expect(activeList.agents).not.toContainEqual(expect.objectContaining({ id: created.id }));
});
