import { beforeEach, describe, expect, it } from '@jest/globals';

import { clearAgentRegistry, createRegisteredTenantAgent } from './agentRegistry.js';
import { archiveTenantAgent } from './archiveTenantAgent.js';
import { getTenantAgent } from './getTenantAgent.js';
import { getTenantAgentStatus } from './getTenantAgentStatus.js';
import { listTenantAgents } from './listTenantAgents.js';
import { reportTenantAgentStatus } from './reportTenantAgentStatus.js';
import { updateTenantAgent } from './updateTenantAgent.js';

describe('packages/api tenant agent handlers', () => {
  const now = new Date('2026-06-24T10:00:00.000Z');

  beforeEach(() => {
    clearAgentRegistry();
  });

  const register = () =>
    createRegisteredTenantAgent({
      id: 'agent-a',
      tenantId: 'tenant-a',
      name: 'Lease Agent',
      type: 'lease',
      now,
    });

  it('lists, gets, updates, and archives tenant agents', async () => {
    const agent = register();

    await expect(listTenantAgents('tenant-a')).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', agents: [agent] }),
    });
    await expect(getTenantAgent('tenant-b', 'agent-a')).resolves.toEqual({
      statusCode: 404,
      body: JSON.stringify({ message: 'Not Found' }),
    });
    await expect(getTenantAgent('tenant-a', 'agent-a')).resolves.toEqual({
      body: JSON.stringify(agent),
    });

    const updated = await updateTenantAgent(
      'tenant-a',
      'agent-a',
      JSON.stringify({ name: 'Updated', type: 'generic' }),
      {
        now: () => new Date('2026-06-24T10:01:00.000Z'),
      },
    );

    expect(JSON.parse(updated.body)).toMatchObject({ name: 'Updated', type: 'generic' });

    await archiveTenantAgent('tenant-a', 'agent-a', { now: () => new Date('2026-06-24T10:02:00.000Z') });
    await expect(listTenantAgents('tenant-a')).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', agents: [] }),
    });
    await expect(archiveTenantAgent('tenant-a', 'missing')).resolves.toEqual({
      statusCode: 404,
      body: JSON.stringify({ message: 'Not Found' }),
    });
  });

  it('rejects invalid updates and returns not found for missing update targets', async () => {
    register();

    await expect(updateTenantAgent('tenant-a', 'agent-a', JSON.stringify({ type: 'worker' }))).resolves.toEqual({
      statusCode: 400,
      body: JSON.stringify({
        message: 'Request body may include a non-empty name, type "lease" or "generic", and description',
      }),
    });
    await expect(updateTenantAgent('tenant-a', 'missing', JSON.stringify({ name: 'Updated' }))).resolves.toEqual({
      statusCode: 404,
      body: JSON.stringify({ message: 'Not Found' }),
    });
  });

  it('reports and reads runtime status', async () => {
    register();

    await expect(getTenantAgentStatus('tenant-a', 'agent-a', { now: () => now })).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        agentId: 'agent-a',
        computedStatus: 'unknown',
        updatedAt: '2026-06-24T10:00:00.000Z',
      }),
    });

    const reported = await reportTenantAgentStatus('tenant-a', 'agent-a', JSON.stringify({ status: 'idle' }), {
      now: () => now,
    });

    expect(JSON.parse(reported.body)).toMatchObject({ reportedStatus: 'idle', computedStatus: 'idle' });
    await expect(reportTenantAgentStatus('tenant-a', 'missing', JSON.stringify({ status: 'idle' }))).resolves.toEqual({
      statusCode: 404,
      body: JSON.stringify({ message: 'Not Found' }),
    });
    await expect(reportTenantAgentStatus('tenant-a', 'agent-a', JSON.stringify({ status: 'paused' }))).resolves.toEqual(
      {
        statusCode: 400,
        body: JSON.stringify({ message: 'Request body must include status "running", "idle", or "error"' }),
      },
    );
    await expect(getTenantAgentStatus('tenant-a', 'missing')).resolves.toEqual({
      statusCode: 404,
      body: JSON.stringify({ message: 'Not Found' }),
    });
  });
});
