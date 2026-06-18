import { json, notFound } from './handlerResults.js';
import { getRegisteredRun } from './runRegistry.js';
import { getTemporalClient } from './temporalClient.js';
import { toPublicRun } from './toPublicRun.js';
import type { GetRun } from './types.js';

export const getRun: GetRun = async (runId, options = {}) => {
  const registeredRun = getRegisteredRun(runId);

  if (!registeredRun) {
    return notFound();
  }

  let temporal = options.temporal;

  /* c8 ignore next 3 -- live Temporal connection is covered by temporalClient tests. */
  if (!temporal) {
    temporal = await getTemporalClient();
  }

  try {
    const run = await temporal.getRunState(registeredRun.tenantId, runId);

    return json(run ?? toPublicRun(registeredRun));
  } catch {
    return json(toPublicRun(registeredRun));
  }
};
