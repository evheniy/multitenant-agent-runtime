import { archiveRegisteredTenantAgent } from './agentRegistry.js';
import { json, notFound } from './handlerResults.js';
import type { ArchiveTenantAgent } from './types.js';

/** Archive one control-plane agent without removing its record. */
export const archiveTenantAgent: ArchiveTenantAgent = async (tenantId, agentId, options = {}) => {
  const agent = archiveRegisteredTenantAgent(tenantId, agentId, options.now?.() ?? new Date());

  return Promise.resolve(agent ? json(agent) : notFound());
};
