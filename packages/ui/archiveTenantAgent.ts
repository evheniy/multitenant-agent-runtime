import { request } from '@vyriy/request';

import type { Agent, RunRequest } from './types.js';

/** Archive one tenant-scoped control-plane agent. */
export const archiveTenantAgent = async (
  apiUrl: string,
  tenantId: string,
  agentId: string,
  requestClient: RunRequest = request,
): Promise<Agent> =>
  requestClient(`${apiUrl}/api/tenants/${encodeURIComponent(tenantId)}/agents/${encodeURIComponent(agentId)}/archive`, {
    method: 'DELETE',
  }) as Promise<Agent>;
