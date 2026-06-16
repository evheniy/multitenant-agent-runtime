import { json, notFound } from './handlerResults.js';
import { getRegisteredTenantRun } from './runRegistry.js';
import { getTemporalClient } from './temporalClient.js';
import type { RejectTenantRun } from './types.js';

export const rejectTenantRun: RejectTenantRun = async (tenantId, runId, options = {}) => {
  if (!getRegisteredTenantRun(tenantId, runId)) {
    return notFound();
  }

  const temporal = options.temporal ?? (await getTemporalClient());
  const run = await temporal.rejectRun(tenantId, runId);

  return json(run ?? { ok: true });
};
