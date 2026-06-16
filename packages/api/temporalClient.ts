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

export type CreateTemporalClientOptions = {
  address?: string;
  namespace?: string;
  taskQueue?: string;
};

const queryState = async (client: Client, tenantId: string, runId: string): Promise<Run | undefined> => {
  const handle = client.workflow.getHandle(createWorkflowId(tenantId, runId));

  try {
    return await handle.query<Run>(getRunStateQuery);
  } catch {
    return undefined;
  }
};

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

export const getTemporalClient = (): Promise<TenantRunTemporal> => {
  temporalClientPromise ??= createTemporalClient();

  return temporalClientPromise;
};

export const resetTemporalClient = (): void => {
  temporalClientPromise = undefined;
};
