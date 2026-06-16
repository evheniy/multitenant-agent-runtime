import { request } from '@vyriy/request';

import type { AgentRun, RunRequest } from './types.js';

/** Reject a run that is waiting for human approval. */
export const rejectTenantRun = async (
  apiUrl: string,
  tenantId: string,
  runId: string,
  requestClient: RunRequest = request,
): Promise<AgentRun> =>
  requestClient(`${apiUrl}/api/tenants/${encodeURIComponent(tenantId)}/runs/${encodeURIComponent(runId)}/reject`, {
    method: 'POST',
  }) as Promise<AgentRun>;
