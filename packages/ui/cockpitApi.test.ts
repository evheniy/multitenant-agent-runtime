import { describe, expect, it } from '@jest/globals';

import { approveTenantRun } from './approveTenantRun.js';
import { cockpitApi } from './cockpitApi.js';
import { createTenantRun } from './createTenantRun.js';
import { getTenantRun } from './getTenantRun.js';
import { listTenantRuns } from './listTenantRuns.js';
import { rejectTenantRun } from './rejectTenantRun.js';

describe('packages/ui/cockpitApi.ts', () => {
  it('bundles the real API client functions', () => {
    expect(cockpitApi).toEqual({
      listTenantRuns,
      createTenantRun,
      getTenantRun,
      approveTenantRun,
      rejectTenantRun,
    });
  });
});
