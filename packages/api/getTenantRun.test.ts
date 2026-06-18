import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { getTenantRun } from './getTenantRun.js';
import { clearRunRegistry, registerTenantRun } from './runRegistry.js';
import type { Run, TenantRunTemporal } from './types.js';

describe('packages/api/getTenantRun.ts', () => {
  const run: Run = {
    tenantId: 'tenant-a',
    runId: 'run-a',
    task: 'Prepare customer report',
    status: 'waiting_approval',
    draft: 'draft-a',
    events: [],
    createdAt: '2026-06-16T00:00:00.000Z',
    updatedAt: '2026-06-16T00:00:01.000Z',
  };
  const temporal: TenantRunTemporal = {
    startRun: jest.fn<TenantRunTemporal['startRun']>(),
    getRunState: jest.fn<TenantRunTemporal['getRunState']>(() => Promise.resolve(run)),
    approveRun: jest.fn<TenantRunTemporal['approveRun']>(),
    rejectRun: jest.fn<TenantRunTemporal['rejectRun']>(),
  };

  beforeEach(() => {
    clearRunRegistry();
    jest.clearAllMocks();
  });

  it('returns the requested run state for the tenant', async () => {
    registerTenantRun({ ...run, workflowId: 'tenant-a:run-a' });

    await expect(getTenantRun('tenant-a', 'run-a', { temporal })).resolves.toEqual({
      body: JSON.stringify(run),
    });
    expect(temporal.getRunState).toHaveBeenCalledWith('tenant-a', 'run-a');
  });

  it('returns not found for cross-tenant access', async () => {
    registerTenantRun({ ...run, workflowId: 'tenant-a:run-a' });

    await expect(getTenantRun('tenant-b', 'run-a', { temporal })).resolves.toEqual({
      body: JSON.stringify({ message: 'Not Found' }),
      statusCode: 404,
    });
    expect(temporal.getRunState).not.toHaveBeenCalled();
  });

  it('returns the registered run when Temporal has no state yet', async () => {
    jest.mocked(temporal.getRunState).mockResolvedValueOnce(undefined);
    registerTenantRun({ ...run, workflowId: 'tenant-a:run-a' });

    await expect(getTenantRun('tenant-a', 'run-a', { temporal })).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
        workflowId: 'tenant-a:run-a',
        status: 'waiting_approval',
        draft: 'draft-a',
        events: [],
        createdAt: '2026-06-16T00:00:00.000Z',
        updatedAt: '2026-06-16T00:00:01.000Z',
      }),
    });
  });

  it('returns the registered run when Temporal cannot be queried yet', async () => {
    jest.mocked(temporal.getRunState).mockRejectedValueOnce(new Error('workflow not ready'));
    registerTenantRun({ ...run, workflowId: 'tenant-a:run-a' });

    await expect(getTenantRun('tenant-a', 'run-a', { temporal })).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
        workflowId: 'tenant-a:run-a',
        status: 'waiting_approval',
        draft: 'draft-a',
        events: [],
        createdAt: '2026-06-16T00:00:00.000Z',
        updatedAt: '2026-06-16T00:00:01.000Z',
      }),
    });
  });
});
