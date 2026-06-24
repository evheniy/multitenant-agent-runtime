import { readAgentUpdateRequest } from './agentRequests.js';
import { updateRegisteredTenantAgent } from './agentRegistry.js';
import { badRequest, json, notFound } from './handlerResults.js';
import type { UpdateTenantAgent } from './types.js';

/** Update mutable control-plane agent fields for one tenant. */
export const updateTenantAgent: UpdateTenantAgent = (tenantId, agentId, body, options = {}) => {
  const request = readAgentUpdateRequest(body);

  if (!request) {
    return Promise.resolve(
      badRequest('Request body may include a non-empty name, type "lease" or "generic", and description'),
    );
  }

  const agent = updateRegisteredTenantAgent(tenantId, agentId, {
    ...request,
    now: options.now?.() ?? new Date(),
  });

  return Promise.resolve(agent ? json(agent) : notFound());
};
