import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { createTenantRun } from './createTenantRun.js';
import { clearRunRegistry, registerTenantRun } from './runRegistry.js';
import { streamRun } from './streamRun.js';
import type { TenantRunTemporal } from './types.js';

describe('packages/api/streamRun.ts', () => {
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

  it('returns status, trace, and result events as SSE', async () => {
    await createTenantRun('tenant-a', JSON.stringify({ task: 'Prepare customer report' }), {
      randomUUID: () => 'run-a',
      temporal,
    });
    jest.mocked(temporal.getRunState).mockResolvedValue({
      tenantId: 'tenant-a',
      runId: 'run-a',
      task: 'Prepare customer report',
      workflowId: 'tenant-a:run-a',
      status: 'completed',
      currentStep: 'completed',
      result: { ok: true },
      events: [],
      traces: [
        {
          traceId: 'trace-run-a',
          observationId: 'worker-success',
          runId: 'run-a',
          workflowId: 'tenant-a:run-a',
          stepId: 'worker',
          name: 'worker.execute',
          type: 'generation',
          status: 'success',
          startedAt: '2026-06-16T00:00:00.000Z',
          endedAt: '2026-06-16T00:00:01.000Z',
        },
      ],
      createdAt: '2026-06-16T00:00:00.000Z',
      updatedAt: '2026-06-16T00:00:01.000Z',
    });

    await expect(streamRun('run-a', { temporal })).resolves.toEqual({
      body: [
        'event: status\ndata: {"runId":"run-a","workflowId":"tenant-a:run-a","stepId":"completed","status":"completed"}\n\n',
        'event: trace\ndata: {"traceId":"trace-run-a","observationId":"worker-success","runId":"run-a","workflowId":"tenant-a:run-a","stepId":"worker","name":"worker.execute","type":"generation","status":"success","startedAt":"2026-06-16T00:00:00.000Z","endedAt":"2026-06-16T00:00:01.000Z"}\n\n',
        'event: result\ndata: {"runId":"run-a","workflowId":"tenant-a:run-a","status":"completed","output":{"ok":true}}\n\n',
      ].join(''),
      headers: {
        'cache-control': 'no-cache',
        connection: 'keep-alive',
        'content-type': 'text/event-stream',
      },
    });
  });

  it('returns an SSE error when the run is unknown', async () => {
    await expect(streamRun('missing', { temporal })).resolves.toEqual({
      body: 'event: error\ndata: {"message":"Not Found"}\n\n',
      headers: {
        'cache-control': 'no-cache',
        connection: 'keep-alive',
        'content-type': 'text/event-stream',
      },
      statusCode: 404,
    });
  });

  it('streams a registry fallback when Temporal has no state yet', async () => {
    await createTenantRun('tenant-a', JSON.stringify({ task: 'Prepare customer report' }), {
      randomUUID: () => 'run-a',
      temporal,
    });
    jest.mocked(temporal.getRunState).mockResolvedValueOnce(undefined);

    await expect(streamRun('run-a', { temporal })).resolves.toEqual({
      body: 'event: status\ndata: {"runId":"run-a","workflowId":"tenant-a:run-a","stepId":"created","status":"running"}\n\n',
      headers: {
        'cache-control': 'no-cache',
        connection: 'keep-alive',
        'content-type': 'text/event-stream',
      },
    });
  });

  it('streams a registry fallback when Temporal cannot be queried', async () => {
    await createTenantRun('tenant-a', JSON.stringify({ task: 'Prepare customer report' }), {
      randomUUID: () => 'run-a',
      temporal,
    });
    jest.mocked(temporal.getRunState).mockRejectedValueOnce(new Error('not ready'));

    await expect(streamRun('run-a', { temporal })).resolves.toEqual({
      body: 'event: status\ndata: {"runId":"run-a","workflowId":"tenant-a:run-a","stepId":"created","status":"running"}\n\n',
      headers: {
        'cache-control': 'no-cache',
        connection: 'keep-alive',
        'content-type': 'text/event-stream',
      },
    });
  });

  it('streams runs without traces and terminal runs without result output', async () => {
    registerTenantRun({
      tenantId: 'tenant-a',
      runId: 'run-a',
      workflowId: 'tenant-a:run-a',
      task: 'Prepare customer report',
      status: 'failed',
      events: [],
      createdAt: '2026-06-16T00:00:00.000Z',
      updatedAt: '2026-06-16T00:00:01.000Z',
    });
    jest.mocked(temporal.getRunState).mockResolvedValueOnce(undefined);

    await expect(streamRun('run-a', { temporal })).resolves.toEqual({
      body: [
        'event: status\ndata: {"runId":"run-a","workflowId":"tenant-a:run-a","status":"failed"}\n\n',
        'event: result\ndata: {"runId":"run-a","workflowId":"tenant-a:run-a","status":"failed","output":null}\n\n',
      ].join(''),
      headers: {
        'cache-control': 'no-cache',
        connection: 'keep-alive',
        'content-type': 'text/event-stream',
      },
    });
  });
});
