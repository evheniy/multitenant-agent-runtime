import type { AgentType, ReportedAgentStatus } from './types.js';

const agentTypes = new Set<AgentType>(['lease', 'generic']);
const reportedStatuses = new Set<ReportedAgentStatus>(['running', 'idle', 'error']);

const parseBody = (body: string | null): Record<string, unknown> | undefined => {
  if (!body) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(body) as unknown;

    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
};

export const readAgentCreateRequest = (body: string | null) => {
  const parsed = parseBody(body);
  const name = typeof parsed?.name === 'string' ? parsed.name.trim() : '';
  const type = parsed?.type;
  const description = typeof parsed?.description === 'string' ? parsed.description.trim() : undefined;

  if (!name || !agentTypes.has(type as AgentType)) {
    return undefined;
  }

  return {
    name,
    type: type as AgentType,
    ...(description ? { description } : {}),
  };
};

export const readAgentUpdateRequest = (body: string | null) => {
  const parsed = parseBody(body);

  if (!parsed) {
    return undefined;
  }

  const name = typeof parsed.name === 'string' ? parsed.name.trim() : undefined;
  const type =
    parsed.type === undefined
      ? undefined
      : agentTypes.has(parsed.type as AgentType)
        ? (parsed.type as AgentType)
        : null;
  const description = typeof parsed.description === 'string' ? parsed.description.trim() : undefined;

  if (name === '' || type === null) {
    return undefined;
  }

  return {
    ...(name ? { name } : {}),
    ...(type ? { type } : {}),
    ...(description === undefined ? {} : { description }),
  };
};

export const readAgentStatusRequest = (body: string | null) => {
  const parsed = parseBody(body);
  const status = parsed?.status;
  const message = typeof parsed?.message === 'string' ? parsed.message.trim() : undefined;
  const lastHeartbeatAt = typeof parsed?.lastHeartbeatAt === 'string' ? parsed.lastHeartbeatAt : undefined;

  if (!reportedStatuses.has(status as ReportedAgentStatus)) {
    return undefined;
  }

  return {
    status: status as ReportedAgentStatus,
    ...(message ? { message } : {}),
    ...(lastHeartbeatAt ? { lastHeartbeatAt } : {}),
  };
};
