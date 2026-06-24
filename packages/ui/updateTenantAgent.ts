import { request } from '@vyriy/request';

import type { Agent, RunRequest, UpdateAgentInput } from './types.js';

/** Update one tenant-scoped control-plane agent. */
export const updateTenantAgent = async (
  apiUrl: string,
  tenantId: string,
  agentId: string,
  input: UpdateAgentInput,
  requestClient: RunRequest = request,
): Promise<Agent> =>
  requestClient(`${apiUrl}/api/tenants/${encodeURIComponent(tenantId)}/agents/${encodeURIComponent(agentId)}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  }) as Promise<Agent>;
