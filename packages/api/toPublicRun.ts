import type { AgentRunEvent, Run } from './types.js';

/** Returns the API-safe run shape without internal registry fields. */
export const toPublicRun = (run: Run & { workflowId?: string }): Run => ({
  tenantId: run.tenantId,
  runId: run.runId,
  task: run.task,
  status: run.status,
  ...(run.draft === undefined ? {} : { draft: run.draft }),
  ...(run.result === undefined ? {} : { result: run.result }),
  events: [...run.events] as AgentRunEvent[],
  createdAt: run.createdAt,
  updatedAt: run.updatedAt,
});
