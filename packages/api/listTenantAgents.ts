import { json } from './handlerResults.js';
import { listRegisteredTenantAgents } from './agentRegistry.js';
import type { ListTenantAgents } from './types.js';

/** List active control-plane agents for one tenant. */
export const listTenantAgents: ListTenantAgents = async (tenantId) =>
  Promise.resolve(json({ tenantId, agents: listRegisteredTenantAgents(tenantId) }));
