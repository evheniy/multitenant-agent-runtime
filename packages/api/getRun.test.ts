import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { getRun } from './getRun.js';
import { clearRunRegistry, registerTenantRun } from './runRegistry.js';
import type { Run, TenantRunTemporal } from './types.js';

describe('packages/api/getRun.ts', () => {
  const run: Run & { workflowId: string } = {
    tenantId: 'demo',
    runId: 'run-a',
    task: 'Analyze this task',
    workflowId: 'demo:run-a',
    status: 'running',
    events: [],
    traces: [],
    createdAt: '2026-06-16T00:00:00.000Z',
    updatedAt: '2026-06-16T00:00:00.000Z',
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

  it('returns not found when a demo run is unknown', async () => {
    await expect(getRun('missing', { temporal })).resolves.toEqual({
      body: JSON.stringify({ message: 'Not Found' }),
      statusCode: 404,
    });
    expect(temporal.getRunState).not.toHaveBeenCalled();
  });

  it('returns Temporal state for a registered demo run', async () => {
    registerTenantRun(run);
    jest.mocked(temporal.getRunState).mockResolvedValueOnce({
      ...run,
      currentStep: 'worker',
      updatedAt: '2026-06-16T00:00:01.000Z',
    });

    await expect(getRun('run-a', { temporal })).resolves.toEqual({
      body: JSON.stringify({
        ...run,
        currentStep: 'worker',
        updatedAt: '2026-06-16T00:00:01.000Z',
      }),
    });
    expect(temporal.getRunState).toHaveBeenCalledWith('demo', 'run-a');
  });

  it('falls back to the registry snapshot when Temporal cannot be queried', async () => {
    jest.mocked(temporal.getRunState).mockRejectedValueOnce(new Error('not ready'));
    registerTenantRun(run);

    await expect(getRun('run-a', { temporal })).resolves.toEqual({
      body: JSON.stringify(run),
    });
  });

  it('falls back to the registry snapshot when Temporal has no state yet', async () => {
    jest.mocked(temporal.getRunState).mockResolvedValueOnce(undefined);
    registerTenantRun(run);

    await expect(getRun('run-a', { temporal })).resolves.toEqual({
      body: JSON.stringify(run),
    });
  });
});
