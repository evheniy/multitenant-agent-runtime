import { randomUUID } from 'node:crypto';

import { createRegisteredTenantAgent } from './agentRegistry.js';
import { readAgentCreateRequest } from './agentRequests.js';
import { badRequest, json } from './handlerResults.js';
import type { CreateTenantAgent } from './types.js';

/** Create an active control-plane agent for one tenant. */
export const createTenantAgent: CreateTenantAgent = (tenantId, body, options = {}) => {
  const request = readAgentCreateRequest(body);

  if (!request) {
    return Promise.resolve(badRequest('Request body must include a non-empty name and type "lease" or "generic"'));
  }

  const agent = createRegisteredTenantAgent({
    id: options.randomUUID?.() ?? randomUUID(),
    tenantId,
    name: request.name,
    type: request.type,
    ...(request.description ? { description: request.description } : {}),
    now: options.now?.() ?? new Date(),
  });

  return Promise.resolve(json(agent, 201));
};
