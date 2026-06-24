import { getRegisteredTenantAgent } from './agentRegistry.js';
import { json, notFound } from './handlerResults.js';
import type { GetTenantAgent } from './types.js';

/** Return one control-plane agent scoped to a tenant. */
export const getTenantAgent: GetTenantAgent = async (tenantId, agentId) => {
  const agent = getRegisteredTenantAgent(tenantId, agentId);

  return Promise.resolve(agent ? json(agent) : notFound());
};
