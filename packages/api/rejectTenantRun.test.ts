import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { rejectTenantRun } from './rejectTenantRun.js';
import { clearRunRegistry, registerTenantRun } from './runRegistry.js';
import type { Run, TenantRunTemporal } from './types.js';

describe('packages/api/rejectTenantRun.ts', () => {
  const run: Run = {
    tenantId: 'tenant-a',
    runId: 'run-a',
    task: 'Prepare customer report',
    status: 'rejected',
    draft: 'draft-a',
    events: [],
    createdAt: '2026-06-16T00:00:00.000Z',
    updatedAt: '2026-06-16T00:00:02.000Z',
  };
  const temporal: TenantRunTemporal = {
    startRun: jest.fn<TenantRunTemporal['startRun']>(),
    getRunState: jest.fn<TenantRunTemporal['getRunState']>(),
    approveRun: jest.fn<TenantRunTemporal['approveRun']>(),
    rejectRun: jest.fn<TenantRunTemporal['rejectRun']>(() => Promise.resolve(run)),
  };

  beforeEach(() => {
    clearRunRegistry();
    jest.clearAllMocks();
  });

  it('signals rejection for a tenant-owned registered run', async () => {
    registerTenantRun({ ...run, status: 'waiting_approval', workflowId: 'tenant-a:run-a' });

    await expect(rejectTenantRun('tenant-a', 'run-a', { temporal })).resolves.toEqual({
      body: JSON.stringify(run),
    });
    expect(temporal.rejectRun).toHaveBeenCalledWith('tenant-a', 'run-a');
  });

  it('returns acknowledgement when updated state is not immediately available', async () => {
    jest.mocked(temporal.rejectRun).mockResolvedValueOnce(undefined);
    registerTenantRun({ ...run, status: 'waiting_approval', workflowId: 'tenant-a:run-a' });

    await expect(rejectTenantRun('tenant-a', 'run-a', { temporal })).resolves.toEqual({
      body: JSON.stringify({ ok: true }),
    });
  });

  it('returns not found for cross-tenant access', async () => {
    registerTenantRun({ ...run, workflowId: 'tenant-a:run-a' });

    await expect(rejectTenantRun('tenant-b', 'run-a', { temporal })).resolves.toEqual({
      body: JSON.stringify({ message: 'Not Found' }),
      statusCode: 404,
    });
    expect(temporal.rejectRun).not.toHaveBeenCalled();
  });
});
