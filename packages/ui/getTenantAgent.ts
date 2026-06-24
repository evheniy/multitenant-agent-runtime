import { request } from '@vyriy/request';

import type { Agent, RunRequest } from './types.js';

/** Fetch one tenant-scoped control-plane agent. */
export const getTenantAgent = async (
  apiUrl: string,
  tenantId: string,
  agentId: string,
  requestClient: RunRequest = request,
): Promise<Agent> =>
  requestClient(
    `${apiUrl}/api/tenants/${encodeURIComponent(tenantId)}/agents/${encodeURIComponent(agentId)}`,
  ) as Promise<Agent>;
