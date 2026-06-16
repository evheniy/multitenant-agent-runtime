import { request } from '@vyriy/request';

import type { CreateRunResponse, RunRequest } from './types.js';

/** Start a new agent run for a tenant with the given task. */
export const createTenantRun = async (
  apiUrl: string,
  tenantId: string,
  task: string,
  requestClient: RunRequest = request,
): Promise<CreateRunResponse> =>
  requestClient(`${apiUrl}/api/tenants/${encodeURIComponent(tenantId)}/runs`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ task }),
  }) as Promise<CreateRunResponse>;
