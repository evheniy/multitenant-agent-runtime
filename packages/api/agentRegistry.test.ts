import { beforeEach, describe, expect, it } from '@jest/globals';

import {
  archiveRegisteredTenantAgent,
  clearAgentRegistry,
  createRegisteredTenantAgent,
  getRegisteredTenantAgent,
  getRegisteredTenantAgentStatus,
  listRegisteredTenantAgents,
  reportRegisteredTenantAgentStatus,
  updateRegisteredTenantAgent,
} from './agentRegistry.js';

describe('packages/api/agentRegistry.ts', () => {
  const now = new Date('2026-06-24T10:00:00.000Z');

  beforeEach(() => {
    clearAgentRegistry();
  });

  it('stores agents by tenant and hides archived agents from the default list', () => {
    const agent = createRegisteredTenantAgent({
      id: 'agent-a',
      tenantId: 'tenant-a',
      name: 'Lease Agent',
      type: 'lease',
      now,
    });
    createRegisteredTenantAgent({
      id: 'agent-b',
      tenantId: 'tenant-b',
      name: 'Other Agent',
      type: 'generic',
      now,
    });

    expect(listRegisteredTenantAgents('tenant-a')).toEqual([agent]);
    expect(getRegisteredTenantAgent('tenant-b', 'agent-a')).toBeUndefined();

    archiveRegisteredTenantAgent('tenant-a', 'agent-a', new Date('2026-06-24T10:01:00.000Z'));

    expect(listRegisteredTenantAgents('tenant-a')).toEqual([]);
    expect(getRegisteredTenantAgent('tenant-a', 'agent-a')?.lifecycleState).toBe('archived');
  });

  it('updates mutable agent fields without crossing tenants', () => {
    createRegisteredTenantAgent({
      id: 'agent-a',
      tenantId: 'tenant-a',
      name: 'Lease Agent',
      type: 'lease',
      description: 'first',
      now,
    });

    expect(
      updateRegisteredTenantAgent('tenant-b', 'agent-a', {
        name: 'Wrong',
        now,
      }),
    ).toBeUndefined();
    const updated = updateRegisteredTenantAgent('tenant-a', 'agent-a', {
      name: 'Updated',
      type: 'generic',
      description: '',
      now: new Date('2026-06-24T10:02:00.000Z'),
    });

    expect(updated).toMatchObject({
      name: 'Updated',
      type: 'generic',
      updatedAt: '2026-06-24T10:02:00.000Z',
    });
    expect(updated).not.toHaveProperty('description');

    expect(
      updateRegisteredTenantAgent('tenant-a', 'agent-a', {
        description: 'Next description',
        now: new Date('2026-06-24T10:02:30.000Z'),
      }),
    ).toMatchObject({
      description: 'Next description',
      updatedAt: '2026-06-24T10:02:30.000Z',
    });

    expect(
      updateRegisteredTenantAgent('tenant-a', 'agent-a', {
        now: new Date('2026-06-24T10:03:00.000Z'),
      }),
    ).toMatchObject({
      name: 'Updated',
      type: 'generic',
      updatedAt: '2026-06-24T10:03:00.000Z',
    });
  });

  it('returns an empty list for tenants without registered agents', () => {
    expect(listRegisteredTenantAgents('missing')).toEqual([]);
  });

  it('computes unknown, reported, and stale runtime status', () => {
    createRegisteredTenantAgent({
      id: 'agent-a',
      tenantId: 'tenant-a',
      name: 'Lease Agent',
      type: 'lease',
      now,
    });

    expect(getRegisteredTenantAgentStatus('tenant-a', 'agent-a', now)).toEqual({
      tenantId: 'tenant-a',
      agentId: 'agent-a',
      computedStatus: 'unknown',
      updatedAt: '2026-06-24T10:00:00.000Z',
    });

    expect(
      reportRegisteredTenantAgentStatus('tenant-a', 'agent-a', {
        status: 'running',
        message: 'ready',
        now,
      }),
    ).toMatchObject({
      reportedStatus: 'running',
      computedStatus: 'running',
      message: 'ready',
    });

    expect(getRegisteredTenantAgentStatus('tenant-a', 'agent-a', new Date('2026-06-24T10:03:01.000Z'))).toMatchObject({
      reportedStatus: 'running',
      computedStatus: 'stale',
    });
  });

  it('returns undefined for missing archive, status, and status report targets', () => {
    expect(archiveRegisteredTenantAgent('tenant-a', 'missing', now)).toBeUndefined();
    expect(getRegisteredTenantAgentStatus('tenant-a', 'missing', now)).toBeUndefined();
    expect(
      reportRegisteredTenantAgentStatus('tenant-a', 'missing', {
        status: 'idle',
        now,
      }),
    ).toBeUndefined();
  });

  it('uses provided heartbeat timestamps and supports status reports without messages', () => {
    createRegisteredTenantAgent({
      id: 'agent-a',
      tenantId: 'tenant-a',
      name: 'Lease Agent',
      type: 'lease',
      now,
    });

    expect(
      reportRegisteredTenantAgentStatus('tenant-a', 'agent-a', {
        status: 'idle',
        lastHeartbeatAt: '2026-06-24T09:59:00.000Z',
        now,
      }),
    ).toEqual({
      tenantId: 'tenant-a',
      agentId: 'agent-a',
      reportedStatus: 'idle',
      computedStatus: 'idle',
      lastHeartbeatAt: '2026-06-24T09:59:00.000Z',
      updatedAt: '2026-06-24T10:00:00.000Z',
    });
  });
});
