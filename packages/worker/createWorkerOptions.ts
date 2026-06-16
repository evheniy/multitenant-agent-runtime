import type { NativeConnection, WorkerOptions } from '@temporalio/worker';

import * as activities from './activities.js';
import type { WorkerEnvironment } from './types.js';

/** The activity implementations registered with the worker. */
export type ActivityImplementations = typeof activities;

export type CreateWorkerOptionsParams = {
  connection: NativeConnection;
  environment: WorkerEnvironment;
  workflowsPath: string;
  activityImplementations?: ActivityImplementations;
};

/**
 * Builds `@temporalio/worker` options from a live connection, the normalized
 * environment, the workflow bundle path, and the activity implementations.
 */
export const createWorkerOptions = ({
  connection,
  environment,
  workflowsPath,
  activityImplementations = activities,
}: CreateWorkerOptionsParams): WorkerOptions => ({
  connection,
  namespace: environment.namespace,
  taskQueue: environment.taskQueue,
  workflowsPath,
  activities: activityImplementations,
});
