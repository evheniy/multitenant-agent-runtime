import { Worker } from '@temporalio/worker';
import type { NativeConnection, WorkerOptions } from '@temporalio/worker';

import { connectToTemporal } from './connectToTemporal.js';
import type { Sleep, TemporalConnect, WorkerLog } from './connectToTemporal.js';
import { createWorkerOptions, type ActivityImplementations } from './createWorkerOptions.js';
import type { WorkerEnvironment } from './types.js';

/** Minimal runnable worker surface (`@temporalio/worker`'s `Worker`). */
export type WorkerRunner = {
  run: () => Promise<void>;
};

/** Factory that builds a runnable worker from `WorkerOptions` (injectable for tests). */
export type CreateTemporalWorker = (options: WorkerOptions) => Promise<WorkerRunner>;

export type RunWorkerOptions = {
  environment: WorkerEnvironment;
  workflowsPath: string;
  connect?: TemporalConnect;
  createWorker?: CreateTemporalWorker;
  sleep?: Sleep;
  log?: WorkerLog;
  activityImplementations?: ActivityImplementations;
};

export type RunWorker = (options: RunWorkerOptions) => Promise<void>;

/**
 * Connects to Temporal (with startup retries), creates a worker for the
 * configured namespace and task queue, logs the connection details, and runs
 * the worker until it stops. The dependencies are injectable for testing.
 */
export const runWorker: RunWorker = async ({
  environment,
  workflowsPath,
  connect,
  createWorker = (options) => Worker.create(options),
  sleep,
  log = console,
  activityImplementations,
}) => {
  const connection: NativeConnection = await connectToTemporal({
    environment,
    connect,
    sleep,
    log,
  });

  const worker = await createWorker(
    createWorkerOptions({
      connection,
      environment,
      workflowsPath,
      activityImplementations,
    }),
  );

  log.log(`[worker] connected to Temporal at ${environment.address}`);
  log.log(`[worker] listening on namespace "${environment.namespace}" task queue "${environment.taskQueue}"`);

  // TODO: this worker is not invoked by the API yet. The next step wires
  //       `POST /api/tenants/:tenantId/runs` to start a workflow on this queue.
  await worker.run();
};
