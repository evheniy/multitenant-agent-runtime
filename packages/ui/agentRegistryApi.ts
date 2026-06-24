import { archiveTenantAgent } from './archiveTenantAgent.js';
import { createTenantAgent } from './createTenantAgent.js';
import { getTenantAgent } from './getTenantAgent.js';
import { getTenantAgentStatus } from './getTenantAgentStatus.js';
import { listTenantAgents } from './listTenantAgents.js';
import { updateTenantAgent } from './updateTenantAgent.js';
import type { AgentRegistryApi } from './types.js';

/** Default control-plane API backed by the real `@vyriy/request` client. */
export const agentRegistryApi: AgentRegistryApi = {
  listTenantAgents,
  createTenantAgent,
  getTenantAgent,
  updateTenantAgent,
  archiveTenantAgent,
  getTenantAgentStatus,
};
