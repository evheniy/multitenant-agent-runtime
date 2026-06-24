import { getRegisteredTenantAgentStatus } from './agentRegistry.js';
import { json, notFound } from './handlerResults.js';
import type { GetTenantAgentStatus } from './types.js';

/** Return the computed runtime status for one tenant agent. */
export const getTenantAgentStatus: GetTenantAgentStatus = async (tenantId, agentId, options = {}) => {
  const status = getRegisteredTenantAgentStatus(tenantId, agentId, options.now?.() ?? new Date());

  return Promise.resolve(status ? json(status) : notFound());
};
