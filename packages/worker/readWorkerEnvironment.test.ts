import { describe, expect, it } from '@jest/globals';

import { readWorkerEnvironment } from './readWorkerEnvironment.js';

describe('packages/worker/readWorkerEnvironment.ts', () => {
  it('returns default worker settings', () => {
    expect(readWorkerEnvironment({})).toEqual({
      address: 'localhost:7233',
      taskQueue: 'agent-runs',
      namespace: 'default',
      connectionAttempts: 30,
      connectionRetryDelayMs: 2000,
    });
  });

  it('reads worker settings from the provided environment source', () => {
    expect(
      readWorkerEnvironment({
        TEMPORAL_ADDRESS: 'temporal:7233',
        TEMPORAL_TASK_QUEUE: 'custom-queue',
        TEMPORAL_NAMESPACE: 'tenant-runtime',
        TEMPORAL_CONNECTION_ATTEMPTS: '5',
        TEMPORAL_CONNECTION_RETRY_DELAY_MS: '250',
      }),
    ).toEqual({
      address: 'temporal:7233',
      taskQueue: 'custom-queue',
      namespace: 'tenant-runtime',
      connectionAttempts: 5,
      connectionRetryDelayMs: 250,
    });
  });

  it('falls back when numeric settings are invalid', () => {
    expect(
      readWorkerEnvironment({
        TEMPORAL_CONNECTION_ATTEMPTS: '0',
        TEMPORAL_CONNECTION_RETRY_DELAY_MS: 'nope',
      }),
    ).toEqual({
      address: 'localhost:7233',
      taskQueue: 'agent-runs',
      namespace: 'default',
      connectionAttempts: 30,
      connectionRetryDelayMs: 2000,
    });
  });
});
