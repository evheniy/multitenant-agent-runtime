import { DockerSandboxRunner } from './dockerSandboxRunner.js';
import { FirecrackerSandboxRunner } from './firecrackerSandboxRunner.js';
import { GVisorSandboxRunner } from './gvisorSandboxRunner.js';
import type {
  ExecuteSandboxedAgentStep,
  FinalizeAgentRun,
  PlanAgentTask,
  PlaceholderActivity,
  ReviewAgentResult,
  RunAgentTask,
  SandboxRunner,
} from './types.js';

/**
 * Placeholder activity for the PoC foundation.
 *
 * TODO: replace with real agent-run side effects (LLM calls, RAG, MCP, tool
 *       execution). Activities are where all non-deterministic work belongs.
 */
export const placeholderActivity: PlaceholderActivity = (input) => {
  const tenantId = input.tenantId ?? 'unknown';
  const runId = input.runId ?? 'unknown';

  return Promise.resolve({
    ok: true,
    tenantId,
    runId,
    message: `placeholder activity ran for tenant "${tenantId}" run "${runId}"`,
  });
};

/**
 * Legacy mock activity retained for compatibility tests and early PoC callers.
 *
 * The durable assignment workflow uses planner, sandbox worker, reviewer, and
 * finalizer activities below instead of this helper.
 */
export const runAgentTask: RunAgentTask = ({ tenantId, runId, task }) =>
  Promise.resolve({
    draft: `Draft result for tenant "${tenantId}" run "${runId}" task "${task}".`,
  });

export const planAgentTask: PlanAgentTask = ({ agents, task }) =>
  Promise.resolve({
    plan: `Plan for "${task}": delegate execution to an isolated worker, then review and finalize.`,
    agents: agents?.length ? agents : ['planner', 'worker', 'reviewer'],
  });

const createSandboxRunner = (): SandboxRunner => {
  switch (process.env.SANDBOX_RUNNER) {
    case 'firecracker':
      return new FirecrackerSandboxRunner();
    /* istanbul ignore next -- requires a host Docker daemon with runsc installed. */
    case 'gvisor':
      return new GVisorSandboxRunner();
    /* istanbul ignore next -- requires a host Docker daemon. */
    default:
      return new DockerSandboxRunner();
  }
};

let sandboxRunner: SandboxRunner | undefined;

export const setSandboxRunnerForTests = (runner: SandboxRunner | undefined): void => {
  sandboxRunner = runner;
};

export const executeSandboxedAgentStep: ExecuteSandboxedAgentStep = async (input) => {
  if (!input.stepId || !input.runId) {
    const error = new Error('Sandbox input must include runId and stepId');
    error.name = 'ValidationError';
    throw error;
  }

  const runner = sandboxRunner ?? createSandboxRunner();

  const result = await runner.execute(input);

  if (result.status !== 'success') {
    const error = new Error(result.error ?? `Sandbox execution ${result.status}`);
    error.name = result.status === 'timeout' ? 'SandboxTimeoutError' : 'SandboxExecutionError';
    throw error;
  }

  return result;
};

export const reviewAgentResult: ReviewAgentResult = ({ runId, sandboxResult }) =>
  Promise.resolve({
    accepted: sandboxResult.status === 'success',
    review:
      sandboxResult.status === 'success'
        ? `Reviewer accepted isolated worker output for run "${runId}".`
        : `Reviewer rejected isolated worker output for run "${runId}": ${sandboxResult.error ?? 'unknown error'}.`,
  });

export const finalizeAgentRun: FinalizeAgentRun = ({ plan, review, sandboxResult, task }) =>
  Promise.resolve({
    result: {
      task,
      plan,
      worker: sandboxResult.output,
      review,
    },
  });
