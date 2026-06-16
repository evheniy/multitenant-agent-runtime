import { describe, expect, it } from '@jest/globals';

import { placeholderActivity } from './activities.js';

describe('packages/worker/activities.ts', () => {
  it('returns a placeholder result for the provided tenant and run', async () => {
    await expect(placeholderActivity({ tenantId: 'tenant-a', runId: 'run-a' })).resolves.toEqual({
      ok: true,
      tenantId: 'tenant-a',
      runId: 'run-a',
      message: 'placeholder activity ran for tenant "tenant-a" run "run-a"',
    });
  });

  it('uses unknown values when optional identifiers are omitted', async () => {
    await expect(placeholderActivity({})).resolves.toEqual({
      ok: true,
      tenantId: 'unknown',
      runId: 'unknown',
      message: 'placeholder activity ran for tenant "unknown" run "unknown"',
    });
  });
});
