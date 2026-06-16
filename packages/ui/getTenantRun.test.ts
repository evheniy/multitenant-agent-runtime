import { describe, expect, it, jest } from '@jest/globals';

import { getTenantRun } from './getTenantRun.js';
import type { RunRequest } from './types.js';

describe('packages/ui/getTenantRun.ts', () => {
  it('requests a single run for the tenant', async () => {
    const run = {
      tenantId: 'tenant-a',
      runId: 'r 1',
      task: 't',
      status: 'running' as const,
    };
    const request = jest.fn<RunRequest>().mockResolvedValue(run);

    const result = await getTenantRun('http://api.local', 'tenant-a', 'r 1', request);

    expect(request).toHaveBeenCalledWith('http://api.local/api/tenants/tenant-a/runs/r%201');
    expect(result).toBe(run);
  });
});
