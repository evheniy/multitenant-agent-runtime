import type { AgentRunEvent, Run } from './types.js';

/** Returns the API-safe run shape without internal registry fields. */
export const toPublicRun = (run: Run & { workflowId?: string }): Run => ({
  tenantId: run.tenantId,
  runId: run.runId,
  task: run.task,
  ...(run.workflowId === undefined ? {} : { workflowId: run.workflowId }),
  status: run.status,
  ...(run.currentStep === undefined ? {} : { currentStep: run.currentStep }),
  ...(run.draft === undefined ? {} : { draft: run.draft }),
  ...(run.review === undefined ? {} : { review: run.review }),
  ...(run.result === undefined ? {} : { result: run.result }),
  events: [...run.events] as AgentRunEvent[],
  ...(run.traces === undefined ? {} : { traces: [...run.traces] }),
  createdAt: run.createdAt,
  updatedAt: run.updatedAt,
});
