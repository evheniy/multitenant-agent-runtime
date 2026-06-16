import { describe, expect, it } from '@jest/globals';

import { getTenantRun } from './getTenantRun.js';

describe('packages/api/getTenantRun.ts', () => {
  it('returns the requested stub run for the tenant', async () => {
    await expect(getTenantRun('tenant-a', 'stub-run-id')).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runId: 'stub-run-id',
        status: 'created',
        mode: 'stub',
      }),
    });
  });
});
