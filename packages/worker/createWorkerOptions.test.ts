import { describe, expect, it } from '@jest/globals';
import type { NativeConnection } from '@temporalio/worker';

import {
  executeSandboxedAgentStep,
  finalizeAgentRun,
  placeholderActivity,
  planAgentTask,
  reviewAgentResult,
  runAgentTask,
} from './activities.js';
import { createWorkerOptions } from './createWorkerOptions.js';

describe('packages/worker/createWorkerOptions.ts', () => {
  it('creates Temporal worker options from package configuration', () => {
    const connection = {} as NativeConnection;

    expect(
      createWorkerOptions({
        connection,
        environment: {
          address: 'temporal:7233',
          taskQueue: 'agent-runs',
          namespace: 'default',
          connectionAttempts: 30,
          connectionRetryDelayMs: 2000,
        },
        workflowsPath: '/app/workflows.js',
      }),
    ).toEqual({
      connection,
      namespace: 'default',
      taskQueue: 'agent-runs',
      workflowsPath: '/app/workflows.js',
      activities: {
        executeSandboxedAgentStep,
        finalizeAgentRun,
        placeholderActivity,
        planAgentTask,
        reviewAgentResult,
        runAgentTask,
      },
    });
  });
});
