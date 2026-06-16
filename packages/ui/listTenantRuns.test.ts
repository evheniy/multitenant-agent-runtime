import { describe, expect, it, jest } from '@jest/globals';

import { listTenantRuns } from './listTenantRuns.js';
import type { RunRequest } from './types.js';

describe('packages/ui/listTenantRuns.ts', () => {
  it('requests the tenant runs endpoint and returns the runs', async () => {
    const request = jest.fn<RunRequest>().mockResolvedValue({ tenantId: 'tenant-a', runs: [{ runId: 'r1' }] });

    const runs = await listTenantRuns('http://api.local', 'tenant a', request);

    expect(request).toHaveBeenCalledWith('http://api.local/api/tenants/tenant%20a/runs');
    expect(runs).toEqual([{ runId: 'r1' }]);
  });

  it('returns an empty list when the payload has no runs', async () => {
    const request = jest.fn<RunRequest>().mockResolvedValue({ tenantId: 'tenant-a' });

    expect(await listTenantRuns('http://api.local', 'tenant-a', request)).toEqual([]);
  });
});
