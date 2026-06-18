import { condition, defineQuery, defineSignal, proxyActivities, setHandler } from '@temporalio/workflow';

import type * as activities from './activities.js';
import type {
  AgentRunEvent,
  AgentRunInput,
  AgentRunWorkflow,
  AgentRunState,
  ExecuteSandboxedAgentStep,
  FinalizeAgentRun,
  PlanAgentTask,
  PlaceholderWorkflow,
  ReviewAgentResult,
  SandboxExecutionResult,
  TraceEvent,
} from './types.js';

const { placeholderActivity } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});
const { planAgentTask, reviewAgentResult, finalizeAgentRun } = proxyActivities<{
  planAgentTask: PlanAgentTask;
  reviewAgentResult: ReviewAgentResult;
  finalizeAgentRun: FinalizeAgentRun;
}>({
  startToCloseTimeout: '30 seconds',
  retry: {
    maximumAttempts: 2,
    nonRetryableErrorTypes: ['ValidationError', 'PolicyViolationError'],
  },
});
const { executeSandboxedAgentStep } = proxyActivities<{
  executeSandboxedAgentStep: ExecuteSandboxedAgentStep;
}>({
  startToCloseTimeout: '45 seconds',
  retry: {
    initialInterval: '1 second',
    maximumAttempts: 3,
    nonRetryableErrorTypes: ['ValidationError', 'PolicyViolationError'],
  },
});

/** Signal that approves a run waiting for human approval. */
export const approveRunSignal = defineSignal('approveRun');
/** Signal that rejects a run waiting for human approval. */
export const rejectRunSignal = defineSignal('rejectRun');
/** Query that returns the current {@link AgentRunState} of a run. */
export const getRunStateQuery = defineQuery<AgentRunState>('getRunState');

const now = (): string => new Date(Date.now()).toISOString();

const createEvent = (message: string): AgentRunEvent => ({
  at: now(),
  message,
});

const createInitialState = ({ tenantId, runId, task }: AgentRunInput): AgentRunState => {
  const createdAt = now();
  const workflowId = `${tenantId}:${runId}`;

  return {
    tenantId,
    runId,
    task,
    workflowId,
    status: 'running',
    currentStep: 'created',
    events: [
      {
        at: createdAt,
        message: 'Run created',
      },
    ],
    traces: [],
    createdAt,
    updatedAt: createdAt,
  };
};

const appendEvent = (state: AgentRunState, message: string): AgentRunState => ({
  ...state,
  events: [
    ...state.events,
    createEvent(message),
  ],
  updatedAt: now(),
});

const updateState = (state: AgentRunState, patch: Partial<AgentRunState>, message: string): AgentRunState =>
  appendEvent(
    {
      ...state,
      ...patch,
      updatedAt: now(),
    },
    message,
  );

const createObservationId = (stepId: string, status: TraceEvent['status']): string => `${stepId}-${status}`;

const appendTrace = (
  state: AgentRunState,
  trace: Omit<TraceEvent, 'traceId' | 'runId' | 'workflowId' | 'startedAt'> & { startedAt?: string },
): AgentRunState => ({
  ...state,
  traces: [
    ...state.traces,
    {
      traceId: `trace-${state.runId}`,
      runId: state.runId,
      workflowId: state.workflowId,
      startedAt: trace.startedAt ?? now(),
      ...trace,
    },
  ],
  updatedAt: now(),
});

const startStep = (state: AgentRunState, stepId: string, input?: unknown): AgentRunState =>
  appendTrace(updateState(state, { currentStep: stepId, status: 'running' }, `${stepId} started`), {
    observationId: createObservationId(stepId, 'started'),
    stepId,
    name: `${stepId}.execute`,
    type: stepId === 'worker' ? 'generation' : 'span',
    status: 'started',
    input,
  });

const finishStep = (
  state: AgentRunState,
  stepId: string,
  output?: unknown,
  status: TraceEvent['status'] = 'success',
): AgentRunState =>
  appendTrace(updateState(state, { currentStep: stepId }, `${stepId} ${status}`), {
    observationId: createObservationId(stepId, status),
    parentObservationId: createObservationId(stepId, 'started'),
    stepId,
    name: `${stepId}.execute`,
    type: stepId === 'worker' ? 'generation' : 'span',
    status,
    output,
    endedAt: now(),
  });

/** Placeholder workflow retained for compatibility and smoke-test coverage. */
export const placeholderWorkflow: PlaceholderWorkflow = async (input) => {
  const result = await placeholderActivity(input);

  return result;
};

/**
 * Durable tenant agent run workflow with human-in-the-loop approval.
 *
 * Orchestrates planner, sandbox worker, reviewer, and finalizer Activities.
 * Untrusted work only happens in {@link executeSandboxedAgentStep}; workflow
 * code records deterministic state and trace events, then waits for either
 * {@link approveRunSignal} or {@link rejectRunSignal}. The full lifecycle,
 * event timeline, and trace observations are exposed through
 * {@link getRunStateQuery}.
 */
export const agentRunWorkflow: AgentRunWorkflow = async (input) => {
  let state = createInitialState(input);
  let approved = false;
  let rejected = false;

  setHandler(getRunStateQuery, () => state);
  setHandler(approveRunSignal, () => {
    approved = true;
  });
  setHandler(rejectRunSignal, () => {
    rejected = true;
  });

  let planResult: Awaited<ReturnType<PlanAgentTask>>;
  let sandboxResult: SandboxExecutionResult;
  let reviewResult: Awaited<ReturnType<ReviewAgentResult>>;
  let finalResult: Awaited<ReturnType<FinalizeAgentRun>>;

  try {
    state = startStep(state, 'planner', input);
    planResult = await planAgentTask(input);
    state = finishStep(state, 'planner', planResult);

    state = startStep(state, 'worker', planResult);
    sandboxResult = await executeSandboxedAgentStep({
      runId: input.runId,
      tenantId: input.tenantId,
      stepId: 'worker',
      input: {
        task: input.task,
        plan: planResult.plan,
        agents: planResult.agents,
      },
      timeoutMs: 30_000,
    });
    state = finishStep(state, 'worker', sandboxResult);

    state = startStep(state, 'reviewer', sandboxResult);
    reviewResult = await reviewAgentResult({
      tenantId: input.tenantId,
      runId: input.runId,
      task: input.task,
      sandboxResult,
    });
    state = finishStep(state, 'reviewer', reviewResult);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const traceStatus = error instanceof Error && error.name === 'SandboxTimeoutError' ? 'timeout' : 'error';
    state = finishStep(state, state.currentStep, { error: message }, traceStatus);
    state = updateState(state, { status: 'failed' }, 'Run failed');

    throw error;
  }

  if (rejected) {
    state = updateState(state, { status: 'rejected' }, 'Run rejected');

    return state;
  }

  state = updateState(
    state,
    { draft: JSON.stringify(sandboxResult.output), review: reviewResult.review, status: 'waiting_approval' },
    'Reviewer produced evaluation',
  );
  state = appendEvent(state, 'Waiting for human approval');

  await condition(() => approved || rejected);

  if (rejected) {
    state = updateState(state, { status: 'rejected' }, 'Run rejected');

    return state;
  }

  try {
    state = startStep(state, 'finalizer', { sandboxResult, review: reviewResult.review });
    finalResult = await finalizeAgentRun({
      tenantId: input.tenantId,
      runId: input.runId,
      task: input.task,
      plan: planResult.plan,
      sandboxResult,
      review: reviewResult.review,
    });
    state = finishStep(state, 'finalizer', finalResult);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    state = finishStep(state, 'finalizer', { error: message }, 'error');
    state = updateState(state, { status: 'failed' }, 'Run failed');

    throw error;
  }

  state = updateState(
    state,
    { result: finalResult.result, status: 'completed', currentStep: 'completed' },
    'Run approved',
  );
  state = appendEvent(state, 'Run completed');

  return state;
};
