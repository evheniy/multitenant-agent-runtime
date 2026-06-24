import { readAgentStatusRequest } from './agentRequests.js';
import { reportRegisteredTenantAgentStatus } from './agentRegistry.js';
import { badRequest, json, notFound } from './handlerResults.js';
import type { ReportTenantAgentStatus } from './types.js';

/** Record a runtime heartbeat for one tenant agent. */
export const reportTenantAgentStatus: ReportTenantAgentStatus = (tenantId, agentId, body, options = {}) => {
  const request = readAgentStatusRequest(body);

  if (!request) {
    return Promise.resolve(badRequest('Request body must include status "running", "idle", or "error"'));
  }

  const status = reportRegisteredTenantAgentStatus(tenantId, agentId, {
    ...request,
    now: options.now?.() ?? new Date(),
  });

  return Promise.resolve(status ? json(status) : notFound());
};
