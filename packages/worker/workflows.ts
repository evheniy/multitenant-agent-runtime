import { condition, defineQuery, defineSignal, proxyActivities, setHandler } from '@temporalio/workflow';

import type * as activities from './activities.js';
import type {
  AgentRunEvent,
  AgentRunInput,
  AgentRunState,
  PlaceholderInput,
  PlaceholderResult,
  RunAgentTaskResult,
} from './types.js';

const { placeholderActivity, runAgentTask } = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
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

  return {
    tenantId,
    runId,
    task,
    status: 'running',
    events: [
      {
        at: createdAt,
        message: 'Run created',
      },
    ],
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

/**
 * Placeholder workflow for the PoC foundation.
 *
 * It simply calls the placeholder activity and returns its result.
 *
 * TODO: implement the real `agentRunWorkflow`:
 *       - tenant-scoped run state
 *       - human-in-the-loop approval via a Temporal signal
 *       - calling the isolated agent runner through activities
 */
export const placeholderWorkflow = async (input: PlaceholderInput): Promise<PlaceholderResult> => {
  const result: PlaceholderResult = await placeholderActivity(input);

  return result;
};

/**
 * Tenant agent run workflow with human-in-the-loop approval.
 *
 * Runs the (mock) agent task to produce a draft, then waits for either
 * {@link approveRunSignal} or {@link rejectRunSignal}. The full lifecycle and
 * its event timeline are exposed through {@link getRunStateQuery}. Returns the
 * final state once the run is completed or rejected; throws if the activity
 * fails, after marking the run `failed`.
 */
export const agentRunWorkflow = async (input: AgentRunInput): Promise<AgentRunState> => {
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

  let activityResult: RunAgentTaskResult;

  try {
    activityResult = await runAgentTask(input);
  } catch (error) {
    state = updateState(state, { status: 'failed' }, 'Run failed');

    throw error;
  }

  state = updateState(state, { draft: activityResult.draft, status: 'waiting_approval' }, 'Agent task produced draft');
  state = appendEvent(state, 'Waiting for human approval');

  await condition(() => approved || rejected);

  if (rejected) {
    state = updateState(state, { status: 'rejected' }, 'Run rejected');

    return state;
  }

  state = updateState(state, { result: state.draft, status: 'completed' }, 'Run approved');
  state = appendEvent(state, 'Run completed');

  return state;
};
