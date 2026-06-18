import { afterEach, describe, expect, it, jest } from '@jest/globals';

import {
  executeSandboxedAgentStep,
  finalizeAgentRun,
  placeholderActivity,
  planAgentTask,
  reviewAgentResult,
  runAgentTask,
  setSandboxRunnerForTests,
} from './activities.js';
import { DockerSandboxRunner } from './dockerSandboxRunner.js';
import type { SandboxRunner } from './types.js';

describe('packages/worker/activities.ts', () => {
  afterEach(() => {
    setSandboxRunnerForTests(undefined);
  });

  it('returns a placeholder result for the provided tenant and run', async () => {
    await expect(placeholderActivity({ tenantId: 'tenant-a', runId: 'run-a' })).resolves.toEqual({
      ok: true,
      tenantId: 'tenant-a',
      runId: 'run-a',
      message: 'placeholder activity ran for tenant "tenant-a" run "run-a"',
    });
  });

  it('uses provided agent names when planning', async () => {
    await expect(
      planAgentTask({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
        agents: ['planner', 'worker'],
      }),
    ).resolves.toEqual({
      plan: 'Plan for "Prepare customer report": delegate execution to an isolated worker, then review and finalize.',
      agents: ['planner', 'worker'],
    });
  });

  it('uses unknown values when optional identifiers are omitted', async () => {
    await expect(placeholderActivity({})).resolves.toEqual({
      ok: true,
      tenantId: 'unknown',
      runId: 'unknown',
      message: 'placeholder activity ran for tenant "unknown" run "unknown"',
    });
  });

  it('returns a deterministic mock draft for an agent task', async () => {
    await expect(
      runAgentTask({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
      }),
    ).resolves.toEqual({
      draft: 'Draft result for tenant "tenant-a" run "run-a" task "Prepare customer report".',
    });
  });

  it('plans, reviews, and finalizes a minimal multi-agent run', async () => {
    await expect(
      planAgentTask({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
      }),
    ).resolves.toEqual({
      plan: 'Plan for "Prepare customer report": delegate execution to an isolated worker, then review and finalize.',
      agents: ['planner', 'worker', 'reviewer'],
    });

    await expect(
      reviewAgentResult({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
        sandboxResult: {
          stepId: 'worker',
          status: 'success',
          output: { answer: 'ok' },
          startedAt: '2026-06-16T00:00:00.000Z',
          endedAt: '2026-06-16T00:00:01.000Z',
        },
      }),
    ).resolves.toEqual({
      accepted: true,
      review: 'Reviewer accepted isolated worker output for run "run-a".',
    });

    await expect(
      finalizeAgentRun({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
        plan: 'plan-a',
        sandboxResult: {
          stepId: 'worker',
          status: 'success',
          output: { answer: 'ok' },
          startedAt: '2026-06-16T00:00:00.000Z',
          endedAt: '2026-06-16T00:00:01.000Z',
        },
        review: 'review-a',
      }),
    ).resolves.toEqual({
      result: {
        task: 'Prepare customer report',
        plan: 'plan-a',
        worker: { answer: 'ok' },
        review: 'review-a',
      },
    });
  });

  it('reviews a failed sandbox result', async () => {
    await expect(
      reviewAgentResult({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
        sandboxResult: {
          stepId: 'worker',
          status: 'error',
          error: 'policy denied',
          startedAt: '2026-06-16T00:00:00.000Z',
          endedAt: '2026-06-16T00:00:01.000Z',
        },
      }),
    ).resolves.toEqual({
      accepted: false,
      review: 'Reviewer rejected isolated worker output for run "run-a": policy denied.',
    });
  });

  it('reviews a failed sandbox result without an error message', async () => {
    await expect(
      reviewAgentResult({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Prepare customer report',
        sandboxResult: {
          stepId: 'worker',
          status: 'error',
          startedAt: '2026-06-16T00:00:00.000Z',
          endedAt: '2026-06-16T00:00:01.000Z',
        },
      }),
    ).resolves.toEqual({
      accepted: false,
      review: 'Reviewer rejected isolated worker output for run "run-a": unknown error.',
    });
  });

  it('runs the untrusted step through the configured sandbox runner', async () => {
    const executeMock = jest.fn<SandboxRunner['execute']>(() =>
      Promise.resolve({
        stepId: 'worker',
        status: 'success',
        output: { answer: 'ok' },
        startedAt: '2026-06-16T00:00:00.000Z',
        endedAt: '2026-06-16T00:00:01.000Z',
      }),
    );
    const runner: SandboxRunner = {
      execute: executeMock,
    };
    setSandboxRunnerForTests(runner);

    await expect(
      executeSandboxedAgentStep({
        tenantId: 'tenant-a',
        runId: 'run-a',
        stepId: 'worker',
        input: { task: 'Prepare customer report' },
      }),
    ).resolves.toEqual(expect.objectContaining({ status: 'success', output: { answer: 'ok' } }));
    expect(executeMock).toHaveBeenCalledWith({
      tenantId: 'tenant-a',
      runId: 'run-a',
      stepId: 'worker',
      input: { task: 'Prepare customer report' },
    });
  });

  it('rejects invalid sandbox activity input as non-retryable validation work', async () => {
    await expect(
      executeSandboxedAgentStep({
        runId: '',
        stepId: 'worker',
        input: {},
      }),
    ).rejects.toMatchObject({
      name: 'ValidationError',
      message: 'Sandbox input must include runId and stepId',
    });
  });

  it('throws when the sandbox runner returns an error result', async () => {
    setSandboxRunnerForTests({
      execute: () =>
        Promise.resolve({
          stepId: 'worker',
          status: 'timeout',
          error: 'execution timed out',
          startedAt: '2026-06-16T00:00:00.000Z',
          endedAt: '2026-06-16T00:00:45.000Z',
        }),
    });

    await expect(
      executeSandboxedAgentStep({
        runId: 'run-a',
        stepId: 'worker',
        input: {},
      }),
    ).rejects.toMatchObject({
      name: 'SandboxTimeoutError',
      message: 'execution timed out',
    });
  });

  it('throws execution errors returned by the sandbox runner', async () => {
    setSandboxRunnerForTests({
      execute: () =>
        Promise.resolve({
          stepId: 'worker',
          status: 'error',
          error: 'container failed',
          startedAt: '2026-06-16T00:00:00.000Z',
          endedAt: '2026-06-16T00:00:45.000Z',
        }),
    });

    await expect(
      executeSandboxedAgentStep({
        runId: 'run-a',
        stepId: 'worker',
        input: {},
      }),
    ).rejects.toMatchObject({
      name: 'SandboxExecutionError',
      message: 'container failed',
    });
  });

  it('uses a fallback message when the sandbox error has no message', async () => {
    setSandboxRunnerForTests({
      execute: () =>
        Promise.resolve({
          stepId: 'worker',
          status: 'error',
          startedAt: '2026-06-16T00:00:00.000Z',
          endedAt: '2026-06-16T00:00:45.000Z',
        }),
    });

    await expect(
      executeSandboxedAgentStep({
        runId: 'run-a',
        stepId: 'worker',
        input: {},
      }),
    ).rejects.toMatchObject({
      name: 'SandboxExecutionError',
      message: 'Sandbox execution error',
    });
  });

  it('can select the Firecracker placeholder runner from the environment', async () => {
    process.env.SANDBOX_RUNNER = 'firecracker';

    try {
      await expect(
        executeSandboxedAgentStep({
          runId: 'run-a',
          stepId: 'worker',
          input: {},
        }),
      ).rejects.toMatchObject({
        name: 'SandboxExecutionError',
        message: 'FirecrackerSandboxRunner is a production placeholder and is not enabled in the local demo.',
      });
    } finally {
      delete process.env.SANDBOX_RUNNER;
    }
  });

  it('can select the hardened Docker runner from the environment', async () => {
    const executeSpy = jest.spyOn(DockerSandboxRunner.prototype, 'execute').mockResolvedValueOnce({
      stepId: 'worker',
      status: 'success',
      output: { answer: 'docker' },
      startedAt: '2026-06-16T00:00:00.000Z',
      endedAt: '2026-06-16T00:00:01.000Z',
    });

    try {
      delete process.env.SANDBOX_RUNNER;

      await expect(
        executeSandboxedAgentStep({
          runId: 'run-a',
          stepId: 'worker',
          input: {},
        }),
      ).resolves.toEqual(expect.objectContaining({ output: { answer: 'docker' } }));
    } finally {
      executeSpy.mockRestore();
    }
  });

  it('can select the gVisor runner from the environment', async () => {
    const executeSpy = jest.spyOn(DockerSandboxRunner.prototype, 'execute').mockResolvedValueOnce({
      stepId: 'worker',
      status: 'success',
      output: { answer: 'gvisor' },
      startedAt: '2026-06-16T00:00:00.000Z',
      endedAt: '2026-06-16T00:00:01.000Z',
    });

    try {
      process.env.SANDBOX_RUNNER = 'gvisor';

      await expect(
        executeSandboxedAgentStep({
          runId: 'run-a',
          stepId: 'worker',
          input: {},
        }),
      ).resolves.toEqual(expect.objectContaining({ output: { answer: 'gvisor' } }));
    } finally {
      delete process.env.SANDBOX_RUNNER;
      executeSpy.mockRestore();
    }
  });
});
