import { randomUUID } from 'node:crypto';

import { badRequest, json } from './handlerResults.js';
import { registerTenantRun } from './runRegistry.js';
import { getTemporalClient } from './temporalClient.js';
import type { CreateRunResponse, CreateTenantRun } from './types.js';

const readTask = (body: string | null): string | undefined => {
  if (!body) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(body) as { task?: unknown };

    return typeof parsed.task === 'string' && parsed.task.trim() ? parsed.task.trim() : undefined;
  } catch {
    return undefined;
  }
};

export const createTenantRun: CreateTenantRun = async (tenantId, body, options = {}) => {
  const task = readTask(body);

  if (!task) {
    return badRequest('Request body must include a non-empty task string');
  }

  const runId = options.randomUUID?.() ?? randomUUID();
  const temporal = options.temporal ?? (await getTemporalClient());
  const { workflowId } = await temporal.startRun({ tenantId, runId, task });
  const createdAt = new Date().toISOString();

  registerTenantRun({
    tenantId,
    runId,
    workflowId,
    task,
    status: 'running',
    events: [
      {
        at: createdAt,
        message: 'Run created',
      },
    ],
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
