import type { ListTenantRuns, RunList } from './types.js';

/**
 * List the runs for a tenant.
 *
 * For the foundation step this returns an empty, stubbed list.
 *
 * TODO: read tenant-scoped run state instead of returning a stub.
 */
export const listTenantRuns: ListTenantRuns = async (tenantId) => {
  const payload: RunList = { tenantId, runs: [], mode: 'stub' };

  return Promise.resolve({ body: JSON.stringify(payload) });
};
