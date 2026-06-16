import { request } from '@vyriy/request';

import type { AgentRun, RunRequest } from './types.js';

/** Approve a run that is waiting for human approval. */
export const approveTenantRun = async (
  apiUrl: string,
  tenantId: string,
  runId: string,
  requestClient: RunRequest = request,
): Promise<AgentRun> =>
  requestClient(`${apiUrl}/api/tenants/${encodeURIComponent(tenantId)}/runs/${encodeURIComponent(runId)}/approve`, {
    method: 'POST',
  }) as Promise<AgentRun>;
