import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const signalMock = jest.fn<(signalName: string) => Promise<void>>();
const queryMock = jest.fn<(queryName: string) => Promise<unknown>>();
const startMock = jest.fn<(workflowType: string, options: unknown) => Promise<void>>();
const getHandleMock = jest.fn<(workflowId: string) => { query: typeof queryMock; signal: typeof signalMock }>(() => ({
  query: queryMock,
  signal: signalMock,
}));
const connectMock = jest.fn((options: unknown) => Promise.resolve({ options }));
const clientMock = jest.fn().mockImplementation((options: unknown) => ({
  options,
  workflow: {
    getHandle: getHandleMock,
    start: startMock,
  },
}));

jest.mock('@temporalio/client', () => ({
  Client: clientMock,
  Connection: {
    connect: connectMock,
  },
}));

describe('packages/api/temporalClient.ts', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    delete process.env.TEMPORAL_ADDRESS;
    delete process.env.TEMPORAL_NAMESPACE;
    delete process.env.TEMPORAL_TASK_QUEUE;
  });

  it('starts agent workflows with tenant-scoped workflow ids', async () => {
    const { createTemporalClient } = await import('./temporalClient.js');
    const temporal = await createTemporalClient({
      address: 'temporal:7233',
      namespace: 'default',
      taskQueue: 'agent-runs',
    });

    await expect(
      temporal.startRun({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
      }),
    ).resolves.toEqual({ workflowId: 'tenant-a:run-a' });
    expect(connectMock).toHaveBeenCalledWith({ address: 'temporal:7233' });
    expect(clientMock).toHaveBeenCalledWith({
      connection: { options: { address: 'temporal:7233' } },
      namespace: 'default',
    });
    expect(startMock).toHaveBeenCalledWith('agentRunWorkflow', {
      args: [
        {
          tenantId: 'tenant-a',
          runId: 'run-a',
          task: 'Prepare customer report',
        },
      ],
      taskQueue: 'agent-runs',
      workflowId: 'tenant-a:run-a',
    });
  });

  it('queries, approves, and rejects runs by tenant-scoped workflow id', async () => {
    const run = {
      tenantId: 'tenant-a',
      runId: 'run-a',
      task: 'Prepare customer report',
      status: 'waiting_approval',
      events: [],
      createdAt: '2026-06-16T00:00:00.000Z',
      updatedAt: '2026-06-16T00:00:00.000Z',
    };
    queryMock.mockResolvedValue(run);

    const { createTemporalClient } = await import('./temporalClient.js');
    const temporal = await createTemporalClient();

    await expect(temporal.getRunState('tenant-a', 'run-a')).resolves.toBe(run);
    await expect(temporal.approveRun('tenant-a', 'run-a')).resolves.toBe(run);
    await expect(temporal.rejectRun('tenant-a', 'run-a')).resolves.toBe(run);

    expect(connectMock).toHaveBeenCalledWith({ address: 'localhost:7233' });
    expect(getHandleMock).toHaveBeenCalledWith('tenant-a:run-a');
    expect(queryMock).toHaveBeenCalledWith('getRunState');
    expect(signalMock).toHaveBeenCalledWith('approveRun');
    expect(signalMock).toHaveBeenCalledWith('rejectRun');
  });

  it('returns undefined when querying workflow state fails', async () => {
    queryMock.mockRejectedValue(new Error('not found'));

    const { createTemporalClient } = await import('./temporalClient.js');
    const temporal = await createTemporalClient();

    await expect(temporal.getRunState('tenant-a', 'run-a')).resolves.toBeUndefined();
  });

  it('returns undefined when a workflow query exceeds the timeout', async () => {
    queryMock.mockReturnValue(new Promise<unknown>(() => {}));

    const { createTemporalClient } = await import('./temporalClient.js');
    const temporal = await createTemporalClient();

    jest.useFakeTimers();

    try {
      const pending = temporal.getRunState('tenant-a', 'run-a');
      await jest.advanceTimersByTimeAsync(5000);

      await expect(pending).resolves.toBeUndefined();
    } finally {
      jest.useRealTimers();
    }
  });

  it('does not cache a failed Temporal connection', async () => {
    connectMock.mockRejectedValueOnce(new Error('Temporal unavailable'));

    const { getTemporalClient } = await import('./temporalClient.js');

    await expect(getTemporalClient()).rejects.toThrow('Temporal unavailable');
    await expect(getTemporalClient()).resolves.toBeDefined();
    expect(connectMock).toHaveBeenCalledTimes(2);
  });

  it('reuses and resets the default Temporal client promise', async () => {
    process.env.TEMPORAL_ADDRESS = 'temporal:7233';
    process.env.TEMPORAL_NAMESPACE = 'default';
    process.env.TEMPORAL_TASK_QUEUE = 'agent-runs';

    const { getTemporalClient, resetTemporalClient } = await import('./temporalClient.js');

    await expect(getTemporalClient()).resolves.toBe(await getTemporalClient());
    expect(connectMock).toHaveBeenCalledTimes(1);

    resetTemporalClient();

    await getTemporalClient();
    expect(connectMock).toHaveBeenCalledTimes(2);
  });
});
