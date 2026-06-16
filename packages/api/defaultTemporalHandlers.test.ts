import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { Run, TenantRunTemporal } from './types.js';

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
  startRun: jest.fn<TenantRunTemporal['startRun']>(({ tenantId, runId }) =>
    Promise.resolve({
      workflowId: `${tenantId}:${runId}`,
    }),
  ),
  getRunState: jest.fn<TenantRunTemporal['getRunState']>(() => Promise.resolve(run)),
  approveRun: jest.fn<TenantRunTemporal['approveRun']>(() => Promise.resolve({ ...run, status: 'completed' })),
  rejectRun: jest.fn<TenantRunTemporal['rejectRun']>(() => Promise.resolve({ ...run, status: 'rejected' })),
};
const getTemporalClientMock = jest.fn(() => Promise.resolve(temporal));

jest.mock('./temporalClient.js', () => ({
  getTemporalClient: getTemporalClientMock,
}));

describe('packages/api default Temporal handler wiring', () => {
  beforeEach(async () => {
    jest.resetModules();
    jest.clearAllMocks();

    const { clearRunRegistry } = await import('./runRegistry.js');
    clearRunRegistry();
  });

  it('uses the default Temporal client when handlers do not receive one', async () => {
    const { approveTenantRun } = await import('./approveTenantRun.js');
    const { createTenantRun } = await import('./createTenantRun.js');
    const { getTenantRun } = await import('./getTenantRun.js');
    const { listTenantRuns } = await import('./listTenantRuns.js');
    const { registerTenantRun } = await import('./runRegistry.js');

    await createTenantRun('tenant-a', JSON.stringify({ task: 'Prepare customer report' }), {
      randomUUID: () => 'run-a',
    });
    registerTenantRun({ ...run, workflowId: 'tenant-a:run-a' });

    await expect(listTenantRuns('tenant-a')).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', runs: [run] }),
    });
    await expect(getTenantRun('tenant-a', 'run-a')).resolves.toEqual({
      body: JSON.stringify(run),
    });
    await expect(approveTenantRun('tenant-a', 'run-a')).resolves.toEqual({
      body: JSON.stringify({ ...run, status: 'completed' }),
    });

    expect(getTemporalClientMock).toHaveBeenCalled();
    expect(temporal.startRun).toHaveBeenCalledWith({
      tenantId: 'tenant-a',
      runId: 'run-a',
      task: 'Prepare customer report',
    });
  });

  it('uses the default Temporal client for rejection', async () => {
    const { rejectTenantRun } = await import('./rejectTenantRun.js');
    const { registerTenantRun } = await import('./runRegistry.js');
    registerTenantRun({ ...run, workflowId: 'tenant-a:run-a' });

    await expect(rejectTenantRun('tenant-a', 'run-a')).resolves.toEqual({
      body: JSON.stringify({ ...run, status: 'rejected' }),
    });
    expect(temporal.rejectRun).toHaveBeenCalledWith('tenant-a', 'run-a');
  });
});
