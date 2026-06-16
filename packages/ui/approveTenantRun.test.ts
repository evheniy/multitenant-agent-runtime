import { describe, expect, it, jest } from '@jest/globals';

import { approveTenantRun } from './approveTenantRun.js';
import type { RunRequest } from './types.js';

describe('packages/ui/approveTenantRun.ts', () => {
  it('posts to the approve endpoint', async () => {
    const run = {
      tenantId: 'tenant-a',
      runId: 'r1',
      task: 't',
      status: 'completed' as const,
    };
    const request = jest.fn<RunRequest>().mockResolvedValue(run);

    const result = await approveTenantRun('http://api.local', 'tenant-a', 'r1', request);

    expect(request).toHaveBeenCalledWith('http://api.local/api/tenants/tenant-a/runs/r1/approve', {
      method: 'POST',
    });
    expect(result).toBe(run);
  });
});
