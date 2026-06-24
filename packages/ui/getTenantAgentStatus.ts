import { request } from '@vyriy/request';

import type { AgentStatus, RunRequest } from './types.js';

/** Fetch one tenant agent's computed runtime status. */
export const getTenantAgentStatus = async (
  apiUrl: string,
  tenantId: string,
  agentId: string,
  requestClient: RunRequest = request,
): Promise<AgentStatus> =>
  requestClient(
    `${apiUrl}/api/tenants/${encodeURIComponent(tenantId)}/agents/${encodeURIComponent(agentId)}/status`,
  ) as Promise<AgentStatus>;
