import { request } from '@vyriy/request';

import type { AgentRun, RunListResponse, RunRequest } from './types.js';

/** Fetch the runs that belong to a tenant. */
export const listTenantRuns = async (
  apiUrl: string,
  tenantId: string,
  requestClient: RunRequest = request,
): Promise<AgentRun[]> => {
  const payload = (await requestClient(
    `${apiUrl}/api/tenants/${encodeURIComponent(tenantId)}/runs`,
  )) as RunListResponse;

  return payload.runs ?? [];
};
