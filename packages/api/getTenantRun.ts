import { json, notFound } from './handlerResults.js';
import { getRegisteredTenantRun } from './runRegistry.js';
import { getTemporalClient } from './temporalClient.js';
import type { GetTenantRun } from './types.js';

export const getTenantRun: GetTenantRun = async (tenantId, runId, options = {}) => {
  if (!getRegisteredTenantRun(tenantId, runId)) {
    return notFound();
  }

  const temporal = options.temporal ?? (await getTemporalClient());
  const run = await temporal.getRunState(tenantId, runId);

  return run ? json(run) : notFound();
};
