import type { NativeConnection, WorkerOptions } from '@temporalio/worker';

import * as activities from './activities.js';
import type { WorkerEnvironment } from './types.js';

export type ActivityImplementations = typeof activities;

export type CreateWorkerOptionsParams = {
  connection: NativeConnection;
  environment: WorkerEnvironment;
  workflowsPath: string;
  activityImplementations?: ActivityImplementations;
};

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
