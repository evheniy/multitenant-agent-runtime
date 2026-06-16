import { describe, expect, it, jest } from '@jest/globals';
import { Worker } from '@temporalio/worker';
import type { NativeConnection } from '@temporalio/worker';

import { runWorker, type CreateTemporalWorker } from './runWorker.js';
import type { TemporalConnect } from './connectToTemporal.js';
import type { WorkerEnvironment } from './types.js';

const environment: WorkerEnvironment = {
  address: 'temporal:7233',
  taskQueue: 'agent-runs',
  namespace: 'default',
  connectionAttempts: 3,
  connectionRetryDelayMs: 25,
};

describe('packages/worker/runWorker.ts', () => {
  it('connects, creates, and runs a Temporal worker', async () => {
    const connection = {} as NativeConnection;
    const connect = jest.fn<TemporalConnect>().mockResolvedValue(connection);
    const run = jest.fn<() => Promise<void>>().mockResolvedValue();
    const createWorker = jest.fn<CreateTemporalWorker>().mockResolvedValue({
      run,
    });
    const log = { log: jest.fn() };

    await runWorker({
      environment,
      workflowsPath: '/app/workflows.js',
      connect,
      createWorker,
      log,
    });

    expect(createWorker).toHaveBeenCalledWith(
      expect.objectContaining({
        connection,
        namespace: 'default',
        taskQueue: 'agent-runs',
        workflowsPath: '/app/workflows.js',
      }),
    );
    expect(run).toHaveBeenCalledTimes(1);
    expect(log.log).toHaveBeenCalledWith('[worker] connected to Temporal at temporal:7233');
    expect(log.log).toHaveBeenCalledWith('[worker] listening on namespace "default" task queue "agent-runs"');
  });

  it('uses Worker.create by default', async () => {
    const connection = {} as NativeConnection;
    const connect = jest.fn<TemporalConnect>().mockResolvedValue(connection);
    const run = jest.fn<() => Promise<void>>().mockResolvedValue();
    const create = jest.spyOn(Worker, 'create').mockResolvedValue({ run } as unknown as Worker);

    await runWorker({
      environment,
      workflowsPath: '/app/workflows.js',
      connect,
      log: { log: jest.fn() },
    });

    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        connection,
        workflowsPath: '/app/workflows.js',
      }),
    );
    expect(run).toHaveBeenCalledTimes(1);
  });
});
