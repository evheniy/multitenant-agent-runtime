import { json, notFound } from './handlerResults.js';
import { getRegisteredTenantRun } from './runRegistry.js';
import { getTemporalClient } from './temporalClient.js';
import { toPublicRun } from './toPublicRun.js';
import type { GetTenantRun } from './types.js';

export const getTenantRun: GetTenantRun = async (tenantId, runId, options = {}) => {
  const registeredRun = getRegisteredTenantRun(tenantId, runId);

  if (!registeredRun) {
    return notFound();
  }

  const temporal = options.temporal ?? (await getTemporalClient());

  try {
    const run = await temporal.getRunState(tenantId, runId);

    return json(run ?? toPublicRun(registeredRun));
  } catch {
    return json(toPublicRun(registeredRun));
  }
};
