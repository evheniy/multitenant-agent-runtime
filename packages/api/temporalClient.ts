import { Client, Connection } from '@temporalio/client';

import type { AgentRunInput, Run, TenantRunTemporal } from './types.js';
import { createWorkflowId } from './workflowIds.js';

const defaultAddress = 'localhost:7233';
const defaultNamespace = 'default';
const defaultTaskQueue = 'agent-runs';
const workflowType = 'agentRunWorkflow';
const getRunStateQuery = 'getRunState';
const approveRunSignal = 'approveRun';
const rejectRunSignal = 'rejectRun';

// A workflow query is only answered while a worker is polling the task queue.
// If no worker answers, the query would otherwise hang until the request budget
// runs out. Bounding it keeps the API responsive and lets callers fall back to
// the registry snapshot instead of blocking.
const queryTimeoutMs = 5000;

const withTimeout = async <T>(operation: Promise<T>, ms: number, label: string): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Temporal ${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
};

/** Overrides for the Temporal connection (each falls back to env/defaults). */
export type CreateTemporalClientOptions = {
  address?: string;
  namespace?: string;
  taskQueue?: string;
};

const queryState = async (client: Client, tenantId: string, runId: string): Promise<Run | undefined> => {
  const handle = client.workflow.getHandle(createWorkflowId(tenantId, runId));

  try {
    return await withTimeout(handle.query<Run>(getRunStateQuery), queryTimeoutMs, 'query');
  } catch {
    return undefined;
  }
};

/**
 * Connects to Temporal and returns a {@link TenantRunTemporal} that starts run
 * workflows and drives them through queries (state) and signals (approve/reject).
 * Connection settings fall back to `TEMPORAL_ADDRESS`, `TEMPORAL_NAMESPACE`, and
 * `TEMPORAL_TASK_QUEUE`.
 */
export const createTemporalClient = async ({
  address = process.env.TEMPORAL_ADDRESS ?? defaultAddress,
  namespace = process.env.TEMPORAL_NAMESPACE ?? defaultNamespace,
  taskQueue = process.env.TEMPORAL_TASK_QUEUE ?? defaultTaskQueue,
}: CreateTemporalClientOptions = {}): Promise<TenantRunTemporal> => {
  const connection = await Connection.connect({ address });
  const client = new Client({ connection, namespace });

  return {
    startRun: async (input: AgentRunInput) => {
      const workflowId = createWorkflowId(input.tenantId, input.runId);

      await client.workflow.start(workflowType, {
        args: [input],
        taskQueue,
        workflowId,
      });

      return { workflowId };
    },
    getRunState: (tenantId, runId) => queryState(client, tenantId, runId),
    approveRun: async (tenantId, runId) => {
      const handle = client.workflow.getHandle(createWorkflowId(tenantId, runId));
      await handle.signal(approveRunSignal);

      return queryState(client, tenantId, runId);
    },
    rejectRun: async (tenantId, runId) => {
      const handle = client.workflow.getHandle(createWorkflowId(tenantId, runId));
      await handle.signal(rejectRunSignal);

      return queryState(client, tenantId, runId);
    },
  };
};

let temporalClientPromise: Promise<TenantRunTemporal> | undefined;

/**
 * Returns a lazily-created, process-wide shared Temporal client. A failed
 * connection is not cached, so a transient Temporal outage does not permanently
 * poison the client — the next call reconnects.
 */
export const getTemporalClient = (): Promise<TenantRunTemporal> => {
  temporalClientPromise ??= createTemporalClient().catch((error: unknown) => {
    temporalClientPromise = undefined;

    throw error;
  });

  return temporalClientPromise;
};

/** Resets the shared client so the next {@link getTemporalClient} reconnects. */
export const resetTemporalClient = (): void => {
  temporalClientPromise = undefined;
};
