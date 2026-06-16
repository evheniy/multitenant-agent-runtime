import { json } from './handlerResults.js';
import { listRegisteredTenantRuns } from './runRegistry.js';
import { getTemporalClient } from './temporalClient.js';
import type { AgentRunEvent, ListTenantRuns, Run, RunList } from './types.js';

const toPublicRun = (run: Run & { workflowId?: string }): Run => ({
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

const queryRun = async (tenantId: string, fallback: Run, options: Parameters<ListTenantRuns>[1]): Promise<Run> => {
  const temporal = options?.temporal ?? (await getTemporalClient());

  try {
    return (await temporal.getRunState(tenantId, fallback.runId)) ?? toPublicRun(fallback);
  } catch {
    return toPublicRun(fallback);
  }
};

export const listTenantRuns: ListTenantRuns = async (tenantId, options = {}) => {
  const registeredRuns = listRegisteredTenantRuns(tenantId);
  const runs = await Promise.all(registeredRuns.map((run) => queryRun(tenantId, run, options)));
  const payload: RunList = { tenantId, runs };

  return json(payload);
};
