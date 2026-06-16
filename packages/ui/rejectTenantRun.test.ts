import { describe, expect, it, jest } from '@jest/globals';

import { rejectTenantRun } from './rejectTenantRun.js';
import type { RunRequest } from './types.js';

describe('packages/ui/rejectTenantRun.ts', () => {
  it('posts to the reject endpoint', async () => {
    const run = {
      tenantId: 'tenant-a',
      runId: 'r1',
      task: 't',
      status: 'rejected' as const,
    };
    const request = jest.fn<RunRequest>().mockResolvedValue(run);

    const result = await rejectTenantRun('http://api.local', 'tenant-a', 'r1', request);

    expect(request).toHaveBeenCalledWith('http://api.local/api/tenants/tenant-a/runs/r1/reject', {
      method: 'POST',
    });
    expect(result).toBe(run);
  });
});
