import { json, notFound } from './handlerResults.js';
import { getRegisteredTenantRun } from './runRegistry.js';
import { getTemporalClient } from './temporalClient.js';
import type { ApproveTenantRun } from './types.js';

export const approveTenantRun: ApproveTenantRun = async (tenantId, runId, options = {}) => {
  if (!getRegisteredTenantRun(tenantId, runId)) {
    return notFound();
  }

  const temporal = options.temporal ?? (await getTemporalClient());
  const run = await temporal.approveRun(tenantId, runId);

  return json(run ?? { ok: true });
};
