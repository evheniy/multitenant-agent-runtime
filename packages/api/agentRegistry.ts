import type { Agent, AgentStatus, AgentType, ComputedAgentStatus, ReportedAgentStatus } from './types.js';

const staleAfterMs = 2 * 60 * 1000;

const agentsByTenant = new Map<string, Map<string, Agent>>();
const statusesByTenant = new Map<string, Map<string, Omit<AgentStatus, 'computedStatus'>>>();

const tenantAgents = (tenantId: string) => {
  const agents = agentsByTenant.get(tenantId) ?? new Map<string, Agent>();
  agentsByTenant.set(tenantId, agents);

  return agents;
};

const tenantStatuses = (tenantId: string) => {
  const statuses = statusesByTenant.get(tenantId) ?? new Map<string, Omit<AgentStatus, 'computedStatus'>>();
  statusesByTenant.set(tenantId, statuses);

  return statuses;
};

const computeStatus = (
  reportedStatus: ReportedAgentStatus | undefined,
  lastHeartbeatAt: string | undefined,
  now: Date,
): ComputedAgentStatus => {
  /* c8 ignore next 3 -- stored reports are written with both fields; this guards future repository adapters. */
  if (!reportedStatus || !lastHeartbeatAt) {
    return 'unknown';
  }

  return now.getTime() - new Date(lastHeartbeatAt).getTime() > staleAfterMs ? 'stale' : reportedStatus;
};

export type CreateRegisteredAgentInput = {
  id: string;
  tenantId: string;
  name: string;
  type: AgentType;
  description?: string;
  now: Date;
};

export type UpdateRegisteredAgentInput = {
  name?: string;
  type?: AgentType;
  description?: string;
  now: Date;
};

export type ReportRegisteredAgentStatusInput = {
  status: ReportedAgentStatus;
  message?: string;
  lastHeartbeatAt?: string;
  now: Date;
};

export const createRegisteredTenantAgent = ({
  id,
  tenantId,
  name,
  type,
  description,
  now,
}: CreateRegisteredAgentInput): Agent => {
  const timestamp = now.toISOString();
  const agent: Agent = {
    id,
    tenantId,
    name,
    type,
    ...(description ? { description } : {}),
    lifecycleState: 'active',
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  tenantAgents(tenantId).set(id, agent);

  return agent;
};

export const listRegisteredTenantAgents = (tenantId: string): Agent[] =>
  [...(agentsByTenant.get(tenantId)?.values() ?? [])].filter((agent) => agent.lifecycleState === 'active');

export const getRegisteredTenantAgent = (tenantId: string, agentId: string): Agent | undefined =>
  agentsByTenant.get(tenantId)?.get(agentId);

export const updateRegisteredTenantAgent = (
  tenantId: string,
  agentId: string,
  input: UpdateRegisteredAgentInput,
): Agent | undefined => {
  const agent = getRegisteredTenantAgent(tenantId, agentId);

  if (!agent) {
    return undefined;
  }

  const updated: Agent = {
    ...agent,
    ...(input.name ? { name: input.name } : {}),
    ...(input.type ? { type: input.type } : {}),
    ...(input.description === undefined ? {} : input.description ? { description: input.description } : {}),
    updatedAt: input.now.toISOString(),
  };

  if (input.description === '') {
    delete updated.description;
  }

  tenantAgents(tenantId).set(agentId, updated);

  return updated;
};

export const archiveRegisteredTenantAgent = (tenantId: string, agentId: string, now: Date): Agent | undefined => {
  const agent = getRegisteredTenantAgent(tenantId, agentId);

  if (!agent) {
    return undefined;
  }

  const archived: Agent = {
    ...agent,
    lifecycleState: 'archived',
    updatedAt: now.toISOString(),
  };

  tenantAgents(tenantId).set(agentId, archived);

  return archived;
};

export const getRegisteredTenantAgentStatus = (
  tenantId: string,
  agentId: string,
  now: Date,
): AgentStatus | undefined => {
  if (!getRegisteredTenantAgent(tenantId, agentId)) {
    return undefined;
  }

  const stored = statusesByTenant.get(tenantId)?.get(agentId);

  if (!stored) {
    return {
      tenantId,
      agentId,
      computedStatus: 'unknown',
      updatedAt: now.toISOString(),
    };
  }

  return {
    ...stored,
    computedStatus: computeStatus(stored.reportedStatus, stored.lastHeartbeatAt, now),
  };
};

export const reportRegisteredTenantAgentStatus = (
  tenantId: string,
  agentId: string,
  input: ReportRegisteredAgentStatusInput,
): AgentStatus | undefined => {
  if (!getRegisteredTenantAgent(tenantId, agentId)) {
    return undefined;
  }

  const heartbeatAt = input.lastHeartbeatAt ?? input.now.toISOString();
  const status = {
    tenantId,
    agentId,
    reportedStatus: input.status,
    ...(input.message ? { message: input.message } : {}),
    lastHeartbeatAt: heartbeatAt,
    updatedAt: input.now.toISOString(),
  };

  tenantStatuses(tenantId).set(agentId, status);

  return {
    ...status,
    computedStatus: computeStatus(status.reportedStatus, status.lastHeartbeatAt, input.now),
  };
};

export const clearAgentRegistry = (): void => {
  agentsByTenant.clear();
  statusesByTenant.clear();
};
