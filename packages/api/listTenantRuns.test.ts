import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { listTenantRuns } from './listTenantRuns.js';
import { clearRunRegistry, registerTenantRun } from './runRegistry.js';
import type { Run, TenantRunTemporal } from './types.js';

describe('packages/api/listTenantRuns.ts', () => {
  const run: Run = {
    tenantId: 'tenant-a',
    runId: 'run-a',
    task: 'Prepare customer report',
    status: 'running',
    events: [],
    createdAt: '2026-06-16T00:00:00.000Z',
    updatedAt: '2026-06-16T00:00:00.000Z',
  };
  const updatedRun: Run = {
    ...run,
    status: 'waiting_approval',
    draft: 'draft-a',
    updatedAt: '2026-06-16T00:00:01.000Z',
  };
  const temporal: TenantRunTemporal = {
    startRun: jest.fn<TenantRunTemporal['startRun']>(),
    getRunState: jest.fn<TenantRunTemporal['getRunState']>((_tenantId, runId) =>
      Promise.resolve(runId === 'run-a' ? updatedRun : undefined),
    ),
    approveRun: jest.fn<TenantRunTemporal['approveRun']>(),
    rejectRun: jest.fn<TenantRunTemporal['rejectRun']>(),
  };

  beforeEach(() => {
    clearRunRegistry();
    jest.clearAllMocks();
  });

  it('returns registered runs for only the requested tenant and queries Temporal state', async () => {
    registerTenantRun({ ...run, workflowId: 'tenant-a:run-a' });
    registerTenantRun({ ...run, tenantId: 'tenant-b', workflowId: 'tenant-b:run-a' });

    await expect(listTenantRuns('tenant-a', { temporal })).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', runs: [updatedRun] }),
    });
    expect(temporal.getRunState).toHaveBeenCalledWith('tenant-a', 'run-a');
  });

  it('returns a safe fallback when workflow state cannot be queried', async () => {
    jest.mocked(temporal.getRunState).mockRejectedValueOnce(new Error('Temporal unavailable'));
    registerTenantRun({ ...run, workflowId: 'tenant-a:run-a' });

    await expect(listTenantRuns('tenant-a', { temporal })).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runs: [
          {
            tenantId: 'tenant-a',
            runId: 'run-a',
            task: 'Prepare customer report',
            workflowId: 'tenant-a:run-a',
            status: 'running',
            events: [],
            createdAt: '2026-06-16T00:00:00.000Z',
            updatedAt: '2026-06-16T00:00:00.000Z',
          },
        ],
      }),
    });
  });

  it('returns a safe fallback when workflow state is unavailable', async () => {
    const fallbackRun = { ...run, runId: 'run-b' };
    registerTenantRun({ ...fallbackRun, workflowId: 'tenant-a:run-b' });

    await expect(listTenantRuns('tenant-a', { temporal })).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runs: [
          {
            tenantId: 'tenant-a',
            runId: 'run-b',
            task: 'Prepare customer report',
            workflowId: 'tenant-a:run-b',
            status: 'running',
            events: [],
            createdAt: '2026-06-16T00:00:00.000Z',
            updatedAt: '2026-06-16T00:00:00.000Z',
          },
        ],
      }),
    });
  });

  it('keeps optional draft and result fields in fallback runs', async () => {
    const fallbackRun: Run = {
      ...run,
      runId: 'run-c',
      status: 'completed',
      draft: 'draft-c',
      result: 'draft-c',
    };
    registerTenantRun({ ...fallbackRun, workflowId: 'tenant-a:run-c' });

    const result = await listTenantRuns('tenant-a', { temporal });

    expect(JSON.parse(result.body)).toEqual({
      tenantId: 'tenant-a',
      runs: [{ ...fallbackRun, workflowId: 'tenant-a:run-c' }],
    });
  });

  it('returns an empty list for a tenant without registered runs', async () => {
    await expect(listTenantRuns('tenant-a', { temporal })).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', runs: [] }),
    });
    expect(temporal.getRunState).not.toHaveBeenCalled();
  });
});
