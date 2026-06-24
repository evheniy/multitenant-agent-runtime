import { describe, expect, it, jest } from '@jest/globals';

import { archiveTenantAgent } from './archiveTenantAgent.js';
import { createTenantAgent } from './createTenantAgent.js';
import { getTenantAgent } from './getTenantAgent.js';
import { getTenantAgentStatus } from './getTenantAgentStatus.js';
import { listTenantAgents } from './listTenantAgents.js';
import { updateTenantAgent } from './updateTenantAgent.js';
import type { RunRequest } from './types.js';

describe('packages/ui agent API clients', () => {
  it('lists tenant agents and returns an empty list when omitted', async () => {
    const request = jest.fn<RunRequest>().mockResolvedValue({ tenantId: 'tenant-a', agents: [{ id: 'agent-a' }] });

    await expect(listTenantAgents('http://api.local', 'tenant a', request)).resolves.toEqual([{ id: 'agent-a' }]);
    expect(request).toHaveBeenCalledWith('http://api.local/api/tenants/tenant%20a/agents');

    request.mockResolvedValueOnce({ tenantId: 'tenant-a' });
    await expect(listTenantAgents('http://api.local', 'tenant-a', request)).resolves.toEqual([]);
  });

  it('uses tenant and agent endpoints for mutations and details', async () => {
    const request = jest.fn<RunRequest>().mockResolvedValue({ id: 'agent-a' });

    await createTenantAgent('http://api.local', 'tenant-a', { name: 'Lease Agent', type: 'lease' }, request);
    expect(request).toHaveBeenLastCalledWith('http://api.local/api/tenants/tenant-a/agents', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Lease Agent', type: 'lease' }),
    });

    await getTenantAgent('http://api.local', 'tenant-a', 'agent a', request);
    expect(request).toHaveBeenLastCalledWith('http://api.local/api/tenants/tenant-a/agents/agent%20a');

    await updateTenantAgent('http://api.local', 'tenant-a', 'agent-a', { type: 'generic' }, request);
    expect(request).toHaveBeenLastCalledWith('http://api.local/api/tenants/tenant-a/agents/agent-a', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ type: 'generic' }),
    });

    await archiveTenantAgent('http://api.local', 'tenant-a', 'agent-a', request);
    expect(request).toHaveBeenLastCalledWith('http://api.local/api/tenants/tenant-a/agents/agent-a/archive', {
      method: 'DELETE',
    });

    await getTenantAgentStatus('http://api.local', 'tenant-a', 'agent-a', request);
    expect(request).toHaveBeenLastCalledWith('http://api.local/api/tenants/tenant-a/agents/agent-a/status');
  });
});
