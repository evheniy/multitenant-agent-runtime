import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { PlaceholderInput, PlaceholderResult, RunAgentTaskInput, RunAgentTaskResult } from './types.js';

const placeholderActivityMock = jest.fn<(input: PlaceholderInput) => Promise<PlaceholderResult>>();
const runAgentTaskMock = jest.fn<(input: RunAgentTaskInput) => Promise<RunAgentTaskResult>>();
const handlers = new Map<string, () => unknown>();

jest.mock('@temporalio/workflow', () => ({
  condition: jest.fn((predicate: () => boolean) => {
    const approve = handlers.get('approveRun');

    if (approve) {
      approve();
    }

    predicate();

    return Promise.resolve(true);
  }),
  defineQuery: jest.fn((name: string) => name),
  defineSignal: jest.fn((name: string) => name),
  proxyActivities: jest.fn(() => ({
    placeholderActivity: placeholderActivityMock,
    runAgentTask: runAgentTaskMock,
  })),
  setHandler: jest.fn((name: string, handler: () => unknown) => {
    handlers.set(name, handler);
  }),
}));

describe('packages/worker/workflows.ts', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
    handlers.clear();
  });

  it('runs the placeholder activity and returns its result', async () => {
    placeholderActivityMock.mockResolvedValue({
      ok: true,
      tenantId: 'tenant-a',
      runId: 'run-a',
      message: 'done',
    });

    const { placeholderWorkflow } = await import('./workflows.js');

    await expect(placeholderWorkflow({ tenantId: 'tenant-a', runId: 'run-a' })).resolves.toEqual({
      ok: true,
      tenantId: 'tenant-a',
      runId: 'run-a',
      message: 'done',
    });
    expect(placeholderActivityMock).toHaveBeenCalledWith({
      tenantId: 'tenant-a',
      runId: 'run-a',
    });
  });

  it('runs an agent task and completes after approval', async () => {
    runAgentTaskMock.mockResolvedValue({
      draft: 'draft-a',
    });

    const { agentRunWorkflow, getRunStateQuery } = await import('./workflows.js');

    await expect(
      agentRunWorkflow({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
        status: 'completed',
        draft: 'draft-a',
        result: 'draft-a',
      }),
    );
    expect(runAgentTaskMock).toHaveBeenCalledWith({
      tenantId: 'tenant-a',
      runId: 'run-a',
      task: 'Prepare customer report',
    });
    expect(handlers.get(getRunStateQuery as unknown as string)?.()).toEqual(
      expect.objectContaining({
        status: 'completed',
        events: expect.arrayContaining([
          expect.objectContaining({ message: 'Run created' }),
          expect.objectContaining({ message: 'Agent task produced draft' }),
          expect.objectContaining({ message: 'Waiting for human approval' }),
          expect.objectContaining({ message: 'Run approved' }),
          expect.objectContaining({ message: 'Run completed' }),
        ]),
      }),
    );
  });

  it('rejects an agent run when the reject signal arrives', async () => {
    runAgentTaskMock.mockResolvedValue({
      draft: 'draft-a',
    });

    const workflow = await import('@temporalio/workflow');
    const conditionMock = workflow.condition as unknown as {
      mockImplementationOnce: (implementation: (predicate: () => boolean) => Promise<boolean>) => void;
    };
    conditionMock.mockImplementationOnce((predicate: () => boolean) => {
      handlers.get('rejectRun')?.();
      return Promise.resolve(predicate());
    });

    const { agentRunWorkflow } = await import('./workflows.js');

    const result = await agentRunWorkflow({
      tenantId: 'tenant-a',
      runId: 'run-a',
      task: 'Prepare customer report',
    });

    expect(result).toEqual(
      expect.objectContaining({
        status: 'rejected',
        draft: 'draft-a',
        events: expect.arrayContaining([expect.objectContaining({ message: 'Run rejected' })]),
      }),
    );
    expect(result).not.toHaveProperty('result');
  });

  it('marks the run failed when the activity fails', async () => {
    const error = new Error('activity failed');
    runAgentTaskMock.mockRejectedValue(error);

    const { agentRunWorkflow, getRunStateQuery } = await import('./workflows.js');

    await expect(
      agentRunWorkflow({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
      }),
    ).rejects.toBe(error);
    expect(handlers.get(getRunStateQuery as unknown as string)?.()).toEqual(
      expect.objectContaining({
        status: 'failed',
        events: expect.arrayContaining([expect.objectContaining({ message: 'Run failed' })]),
      }),
    );
  });
});
