import { request } from '@vyriy/request';

import type { AgentRun, RunRequest } from './types.js';

/** Fetch a single run for a tenant. */
export const getTenantRun = async (
  apiUrl: string,
  tenantId: string,
  runId: string,
  requestClient: RunRequest = request,
): Promise<AgentRun> =>
  requestClient(
    `${apiUrl}/api/tenants/${encodeURIComponent(tenantId)}/runs/${encodeURIComponent(runId)}`,
  ) as Promise<AgentRun>;
