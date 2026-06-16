import type { GetTenantRun, Run } from './types.js';

/**
 * Get a single run for a tenant.
 *
 * For the foundation step this returns a stubbed run.
 *
 * TODO: query Temporal workflow state instead of returning a stub.
 */
export const getTenantRun: GetTenantRun = async (tenantId, runId) => {
  const payload: Run = {
    tenantId,
    runId,
    status: 'created',
    mode: 'stub',
  };

  return Promise.resolve({ body: JSON.stringify(payload) });
};
