import type { NativeConnection, WorkerOptions } from '@temporalio/worker';

import * as activities from './activities.js';
import type { WorkerEnvironment } from './types.js';

/** The activity implementations registered with the worker. */
export type ActivityImplementations = typeof activities;

export type CreateWorkerOptions = (params: {
  connection: NativeConnection;
  environment: WorkerEnvironment;
  workflowsPath: string;
  activityImplementations?: ActivityImplementations;
}) => WorkerOptions;

/**
 * Builds `@temporalio/worker` options from a live connection, the normalized
 * environment, the workflow bundle path, and the activity implementations.
 */
export const createWorkerOptions: CreateWorkerOptions = ({
  connection,
  environment,
  workflowsPath,
  activityImplementations = activities,
}) => ({
  connection,
  namespace: environment.namespace,
  taskQueue: environment.taskQueue,
  workflowsPath,
  activities: activityImplementations,
});
