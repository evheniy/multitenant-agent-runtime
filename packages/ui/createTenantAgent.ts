import { request } from '@vyriy/request';

import type { Agent, CreateAgentInput, RunRequest } from './types.js';

/** Register a new control-plane agent for a tenant. */
export const createTenantAgent = async (
  apiUrl: string,
  tenantId: string,
  input: CreateAgentInput,
  requestClient: RunRequest = request,
): Promise<Agent> =>
  requestClient(`${apiUrl}/api/tenants/${encodeURIComponent(tenantId)}/agents`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(input),
  }) as Promise<Agent>;
