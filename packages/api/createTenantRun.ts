import type { CreateTenantRun, Run } from './types.js';

/**
 * Create a run for a tenant.
 *
 * For the foundation step this returns a stubbed run.
 *
 * TODO: start the Temporal `agentRunWorkflow` on the `agent-runs` task queue
 *       and return the started workflow/run id.
 */
export const createTenantRun: CreateTenantRun = async (tenantId) => {
  const payload: Run = {
    tenantId,
    runId: 'stub-run-id',
    status: 'created',
    mode: 'stub',
  };

  return Promise.resolve({ body: JSON.stringify(payload) });
};
