import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { createRun, createTenantRun } from './createTenantRun.js';
import { clearRunRegistry, getRegisteredTenantRun } from './runRegistry.js';
import type { TenantRunTemporal } from './types.js';

describe('packages/api/createTenantRun.ts', () => {
  const temporal: TenantRunTemporal = {
    startRun: jest.fn<TenantRunTemporal['startRun']>(({ tenantId, runId }) =>
      Promise.resolve({
        workflowId: `${tenantId}:${runId}`,
      }),
    ),
    getRunState: jest.fn<TenantRunTemporal['getRunState']>(),
    approveRun: jest.fn<TenantRunTemporal['approveRun']>(),
    rejectRun: jest.fn<TenantRunTemporal['rejectRun']>(),
  };

  beforeEach(() => {
    clearRunRegistry();
    jest.clearAllMocks();
  });

  it('starts a Temporal workflow and registers the run for the tenant', async () => {
    await expect(
      createTenantRun('tenant-a', JSON.stringify({ task: ' Prepare customer report ' }), {
        randomUUID: () => '2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
        temporal,
      }),
    ).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runId: '2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
        workflowId: 'tenant-a:2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
        status: 'running',
      }),
    });
    expect(temporal.startRun).toHaveBeenCalledWith({
      tenantId: 'tenant-a',
      runId: '2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
      task: 'Prepare customer report',
    });
    expect(getRegisteredTenantRun('tenant-a', '2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1')).toEqual(
      expect.objectContaining({
        tenantId: 'tenant-a',
        runId: '2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
        task: 'Prepare customer report',
        status: 'running',
        workflowId: 'tenant-a:2f8f5a60-9a2e-4e25-b4df-1448b5f6f1d1',
      }),
    );
  });

  it('accepts assignment-style input and agent names', async () => {
    await createTenantRun('tenant-a', JSON.stringify({ input: 'Analyze this task', agents: ['planner', 'worker'] }), {
      randomUUID: () => 'run-a',
      temporal,
    });

    expect(temporal.startRun).toHaveBeenCalledWith({
      tenantId: 'tenant-a',
      runId: 'run-a',
      task: 'Analyze this task',
      agents: ['planner', 'worker'],
    });
  });

  it('starts a demo run through POST /runs response shape', async () => {
    await expect(
      createRun(JSON.stringify({ input: 'Analyze this task', agents: ['planner', 'worker', 'reviewer'] }), {
        randomUUID: () => 'run-a',
        temporal,
      }),
    ).resolves.toEqual({
      body: JSON.stringify({
        runId: 'run-a',
        workflowId: 'demo:run-a',
        status: 'started',
      }),
    });
    expect(temporal.startRun).toHaveBeenCalledWith({
      tenantId: 'demo',
      runId: 'run-a',
      task: 'Analyze this task',
      agents: ['planner', 'worker', 'reviewer'],
    });
  });

  it('returns the validation error through POST /runs', async () => {
    await expect(createRun(JSON.stringify({ input: '' }), { temporal })).resolves.toEqual({
      body: JSON.stringify({
        message: 'Request body must include a non-empty task string or input string',
      }),
      statusCode: 400,
    });
  });

  it('generates a run id when no id generator is provided', async () => {
    const result = await createTenantRun('tenant-a', JSON.stringify({ task: 'Prepare customer report' }), {
      temporal,
    });
    const payload = JSON.parse(result.body) as { runId: string; workflowId: string };

    expect(payload.runId).toEqual(expect.any(String));
    expect(payload.workflowId).toBe(`tenant-a:${payload.runId}`);
    expect(temporal.startRun).toHaveBeenCalledWith({
      tenantId: 'tenant-a',
      runId: payload.runId,
      task: 'Prepare customer report',
    });
  });

  it.each([
    null,
    '',
    '{',
    JSON.stringify({ task: '' }),
    JSON.stringify({ task: '   ' }),
    JSON.stringify({ task: 1 }),
  ])('returns bad request for invalid body %#', async (body) => {
    await expect(createTenantRun('tenant-a', body, { temporal })).resolves.toEqual({
      body: JSON.stringify({
        message: 'Request body must include a non-empty task string or input string',
      }),
      statusCode: 400,
    });
    expect(temporal.startRun).not.toHaveBeenCalled();
  });
});
