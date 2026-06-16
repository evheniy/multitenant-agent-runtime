import { describe, expect, it } from '@jest/globals';

import { createTenantRun } from './createTenantRun.js';

describe('packages/api/createTenantRun.ts', () => {
  it('returns a created stub run for the tenant', async () => {
    await expect(createTenantRun('tenant-a')).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runId: 'stub-run-id',
        status: 'created',
        mode: 'stub',
      }),
    });
  });
});
