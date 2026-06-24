import { beforeEach, describe, expect, it } from '@jest/globals';

import { clearAgentRegistry } from './agentRegistry.js';
import { createTenantAgent } from './createTenantAgent.js';

describe('packages/api/createTenantAgent.ts', () => {
  beforeEach(() => {
    clearAgentRegistry();
  });

  it('creates a tenant agent from valid input', async () => {
    await expect(
      createTenantAgent('tenant-a', JSON.stringify({ name: ' Lease Agent ', type: 'lease', description: ' demo ' }), {
        randomUUID: () => 'agent-a',
        now: () => new Date('2026-06-24T10:00:00.000Z'),
      }),
    ).resolves.toEqual({
      statusCode: 201,
      body: JSON.stringify({
        id: 'agent-a',
        tenantId: 'tenant-a',
        name: 'Lease Agent',
        type: 'lease',
        description: 'demo',
        lifecycleState: 'active',
        createdAt: '2026-06-24T10:00:00.000Z',
        updatedAt: '2026-06-24T10:00:00.000Z',
      }),
    });
  });

  it('rejects missing name and invalid type', async () => {
    await expect(createTenantAgent('tenant-a', JSON.stringify({ name: '', type: 'worker' }))).resolves.toEqual({
      statusCode: 400,
      body: JSON.stringify({ message: 'Request body must include a non-empty name and type "lease" or "generic"' }),
    });
  });

  it('can create with default id and clock dependencies', async () => {
    const result = await createTenantAgent('tenant-a', JSON.stringify({ name: 'Generic Agent', type: 'generic' }));
    const payload = JSON.parse(result.body) as { id: string; description?: string; createdAt: string };

    expect(result.statusCode).toBe(201);
    expect(payload.id).toEqual(expect.any(String));
    expect(payload.description).toBeUndefined();
    expect(payload.createdAt).toEqual(expect.any(String));
  });
});
