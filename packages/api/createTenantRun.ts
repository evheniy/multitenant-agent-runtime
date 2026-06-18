import { randomUUID } from 'node:crypto';

import { badRequest, json } from './handlerResults.js';
import { registerTenantRun } from './runRegistry.js';
import { getTemporalClient } from './temporalClient.js';
import type { CreateRun, CreateRunResponse, CreateTenantRun } from './types.js';

const demoTenantId = 'demo';

const readRunRequest = (body: string | null): { task: string; agents?: string[] } | undefined => {
  if (!body) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(body) as { agents?: unknown; input?: unknown; task?: unknown };
    const task =
      typeof parsed.task === 'string' && parsed.task.trim()
        ? parsed.task.trim()
        : typeof parsed.input === 'string' && parsed.input.trim()
          ? parsed.input.trim()
          : undefined;

    if (!task) {
      return undefined;
    }

    return {
      task,
      ...(Array.isArray(parsed.agents) && parsed.agents.every((agent) => typeof agent === 'string')
        ? { agents: parsed.agents }
        : {}),
    };
  } catch {
    return undefined;
  }
};

export const createTenantRun: CreateTenantRun = async (tenantId, body, options = {}) => {
  const request = readRunRequest(body);

  if (!request) {
    return badRequest('Request body must include a non-empty task string or input string');
  }

  const runId = options.randomUUID?.() ?? randomUUID();
  const temporal = options.temporal ?? (await getTemporalClient());
  const { workflowId } = await temporal.startRun({
    tenantId,
    runId,
    task: request.task,
    agents: request.agents,
  });
  const createdAt = new Date().toISOString();

  registerTenantRun({
    tenantId,
    runId,
    workflowId,
    task: request.task,
    status: 'running',
    currentStep: 'created',
    events: [
      {
        at: createdAt,
        message: 'Run created',
      },
    ],
    traces: [],
    createdAt,
    updatedAt: createdAt,
  });

  const payload: CreateRunResponse = {
    tenantId,
    runId,
    workflowId,
    status: 'running',
  };

  return json(payload);
};

export const createRun: CreateRun = async (body, options = {}) => {
  const result = await createTenantRun(demoTenantId, body, options);

  if (result.statusCode !== undefined && result.statusCode >= 400) {
    return result;
  }

  const payload = JSON.parse(result.body) as CreateRunResponse;

  return json({
    runId: payload.runId,
    workflowId: payload.workflowId,
    status: 'started',
  });
};
