import { describe, expect, it } from '@jest/globals';

import { listTenantRuns } from './listTenantRuns.js';

describe('packages/api/listTenantRuns.ts', () => {
  it('returns an empty stub run list for the tenant', async () => {
    await expect(listTenantRuns('tenant-a')).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', runs: [], mode: 'stub' }),
    });
  });
});
