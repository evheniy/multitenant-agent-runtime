import { describe, expect, it, jest } from '@jest/globals';

import { createTenantRun } from './createTenantRun.js';
import type { RunRequest } from './types.js';

describe('packages/ui/createTenantRun.ts', () => {
  it('posts the task to the tenant runs endpoint', async () => {
    const response = {
      tenantId: 'tenant-a',
      runId: 'r1',
      workflowId: 'wf1',
      status: 'running' as const,
    };
    const request = jest.fn<RunRequest>().mockResolvedValue(response);

    const created = await createTenantRun('http://api.local', 'tenant-a', 'Prepare report', request);

    expect(request).toHaveBeenCalledWith('http://api.local/api/tenants/tenant-a/runs', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ task: 'Prepare report' }),
    });
    expect(created).toBe(response);
  });
});
