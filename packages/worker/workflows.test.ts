import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import type {
  ExecuteSandboxedAgentStep,
  FinalizeAgentRun,
  PlanAgentTask,
  PlaceholderActivity,
  ReviewAgentResult,
  RunAgentTask,
} from './types.js';

const placeholderActivityMock = jest.fn<PlaceholderActivity>();
const runAgentTaskMock = jest.fn<RunAgentTask>();
const planAgentTaskMock = jest.fn<PlanAgentTask>();
const executeSandboxedAgentStepMock = jest.fn<ExecuteSandboxedAgentStep>();
const reviewAgentResultMock = jest.fn<ReviewAgentResult>();
const finalizeAgentRunMock = jest.fn<FinalizeAgentRun>();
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
    executeSandboxedAgentStep: executeSandboxedAgentStepMock,
    finalizeAgentRun: finalizeAgentRunMock,
    placeholderActivity: placeholderActivityMock,
    planAgentTask: planAgentTaskMock,
    reviewAgentResult: reviewAgentResultMock,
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
    planAgentTaskMock.mockResolvedValue({
      plan: 'plan-a',
      agents: ['planner', 'worker', 'reviewer'],
    });
    executeSandboxedAgentStepMock.mockResolvedValue({
      stepId: 'worker',
      status: 'success',
      output: { answer: 'draft-a' },
      startedAt: '2026-06-16T00:00:00.000Z',
      endedAt: '2026-06-16T00:00:01.000Z',
    });
    reviewAgentResultMock.mockResolvedValue({
      accepted: true,
      review: 'review-a',
    });
    finalizeAgentRunMock.mockResolvedValue({
      result: { final: 'result-a' },
    });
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

  it('runs a durable multi-agent flow and completes after approval', async () => {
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
        draft: '{"answer":"draft-a"}',
        review: 'review-a',
        result: { final: 'result-a' },
      }),
    );
    expect(planAgentTaskMock).toHaveBeenCalledWith({
      tenantId: 'tenant-a',
      runId: 'run-a',
      task: 'Prepare customer report',
    });
    expect(executeSandboxedAgentStepMock).toHaveBeenCalledWith(
      expect.objectContaining({
        runId: 'run-a',
        tenantId: 'tenant-a',
        stepId: 'worker',
      }),
    );
    expect(reviewAgentResultMock).toHaveBeenCalled();
    expect(finalizeAgentRunMock).toHaveBeenCalled();
    expect(handlers.get(getRunStateQuery as unknown as string)?.()).toEqual(
      expect.objectContaining({
        status: 'completed',
        events: expect.arrayContaining([
          expect.objectContaining({ message: 'Run created' }),
          expect.objectContaining({ message: 'planner started' }),
          expect.objectContaining({ message: 'worker started' }),
          expect.objectContaining({ message: 'reviewer started' }),
          expect.objectContaining({ message: 'Reviewer produced evaluation' }),
          expect.objectContaining({ message: 'Waiting for human approval' }),
          expect.objectContaining({ message: 'Run approved' }),
          expect.objectContaining({ message: 'Run completed' }),
        ]),
        traces: expect.arrayContaining([
          expect.objectContaining({ stepId: 'planner', status: 'started' }),
          expect.objectContaining({ stepId: 'worker', type: 'generation', status: 'success' }),
          expect.objectContaining({ stepId: 'finalizer', status: 'success' }),
        ]),
      }),
    );
  });

  it('rejects an agent run when the reject signal arrives', async () => {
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
        draft: '{"answer":"draft-a"}',
        events: expect.arrayContaining([expect.objectContaining({ message: 'Run rejected' })]),
      }),
    );
    expect(result).not.toHaveProperty('result');
  });

  it('rejects an agent run when rejection arrives before approval wait', async () => {
    planAgentTaskMock.mockImplementationOnce(() => {
      handlers.get('rejectRun')?.();

      return Promise.resolve({
        plan: 'plan-a',
        agents: ['planner', 'worker', 'reviewer'],
      });
    });

    const { agentRunWorkflow } = await import('./workflows.js');

    await expect(
      agentRunWorkflow({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        status: 'rejected',
        events: expect.arrayContaining([expect.objectContaining({ message: 'Run rejected' })]),
      }),
    );
    expect(finalizeAgentRunMock).not.toHaveBeenCalled();
  });

  it('marks the run failed when the sandbox activity fails', async () => {
    const error = new Error('activity failed');
    executeSandboxedAgentStepMock.mockRejectedValue(error);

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

  it('records a timeout trace when the sandbox activity times out', async () => {
    const error = new Error('sandbox timed out');
    error.name = 'SandboxTimeoutError';
    executeSandboxedAgentStepMock.mockRejectedValue(error);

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
        traces: expect.arrayContaining([
          expect.objectContaining({
            stepId: 'worker',
            status: 'timeout',
            output: { error: 'sandbox timed out' },
          }),
        ]),
      }),
    );
  });

  it('marks the run failed when the sandbox activity throws a non-Error value', async () => {
    executeSandboxedAgentStepMock.mockRejectedValue('sandbox failed');

    const { agentRunWorkflow, getRunStateQuery } = await import('./workflows.js');

    await expect(
      agentRunWorkflow({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
      }),
    ).rejects.toBe('sandbox failed');
    expect(handlers.get(getRunStateQuery as unknown as string)?.()).toEqual(
      expect.objectContaining({
        status: 'failed',
        traces: expect.arrayContaining([expect.objectContaining({ output: { error: 'sandbox failed' } })]),
      }),
    );
  });

  it('marks the run failed when the finalizer activity fails', async () => {
    const error = new Error('finalizer failed');
    finalizeAgentRunMock.mockRejectedValue(error);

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
        events: expect.arrayContaining([
          expect.objectContaining({ message: 'finalizer error' }),
          expect.objectContaining({ message: 'Run failed' }),
        ]),
      }),
    );
  });

  it('marks the run failed when the finalizer activity throws a non-Error value', async () => {
    finalizeAgentRunMock.mockRejectedValue('finalizer failed');

    const { agentRunWorkflow, getRunStateQuery } = await import('./workflows.js');

    await expect(
      agentRunWorkflow({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
      }),
    ).rejects.toBe('finalizer failed');
    expect(handlers.get(getRunStateQuery as unknown as string)?.()).toEqual(
      expect.objectContaining({
        status: 'failed',
        traces: expect.arrayContaining([expect.objectContaining({ output: { error: 'finalizer failed' } })]),
      }),
    );
  });
});
