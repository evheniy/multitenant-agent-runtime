import { request } from '@vyriy/request';

import type { Agent, AgentListResponse, RunRequest } from './types.js';

/** Fetch active control-plane agents that belong to a tenant. */
export const listTenantAgents = async (
  apiUrl: string,
  tenantId: string,
  requestClient: RunRequest = request,
): Promise<Agent[]> => {
  const payload = (await requestClient(
    `${apiUrl}/api/tenants/${encodeURIComponent(tenantId)}/agents`,
  )) as AgentListResponse;

  return payload.agents ?? [];
};
