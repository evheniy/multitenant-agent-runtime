import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const environment = {
  address: 'temporal:7233',
  taskQueue: 'agent-runs',
  namespace: 'default',
  connectionAttempts: 30,
  connectionRetryDelayMs: 2000,
};
let environmentSources: unknown[] = [];
const readWorkerEnvironmentMock = jest.fn((source: unknown) => {
  environmentSources.push(source);

  return environment;
});
const runWorkerMock = jest.fn((options: unknown) => Promise.resolve(options).then(() => undefined));

jest.mock('@p/worker', () => ({
  readWorkerEnvironment: readWorkerEnvironmentMock,
  runWorker: runWorkerMock,
}));

describe('workspaces/worker/index.ts', () => {
  const previousWorkflowsPath = process.env.TEMPORAL_WORKFLOWS_PATH;

  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    environmentSources = [];
    runWorkerMock.mockImplementation((options: unknown) => Promise.resolve(options).then(() => undefined));
  });

  afterEach(() => {
    if (previousWorkflowsPath === undefined) {
      delete process.env.TEMPORAL_WORKFLOWS_PATH;
    } else {
      process.env.TEMPORAL_WORKFLOWS_PATH = previousWorkflowsPath;
    }
  });

  it('starts the package worker runtime from process configuration', async () => {
    process.env.TEMPORAL_WORKFLOWS_PATH = '/app/workflows.js';

    await import('./index.js');

    expect(readWorkerEnvironmentMock).toHaveBeenCalledWith(process.env);
    expect(environmentSources).toEqual([process.env]);
    expect(runWorkerMock).toHaveBeenCalledWith({
      environment,
      workflowsPath: '/app/workflows.js',
    });
  });

  it('logs and exits when the worker runtime fails', async () => {
    const error = new Error('boom');
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const processExit = jest.spyOn(process, 'exit').mockImplementation((() => undefined) as never);
    runWorkerMock.mockRejectedValue(error);

    await import('./index.js');
    await Promise.resolve();

    expect(consoleError).toHaveBeenCalledWith('[worker] fatal error', error);
    expect(processExit).toHaveBeenCalledWith(1);
  });
});
