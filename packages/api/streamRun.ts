import { getRegisteredRun } from './runRegistry.js';
import { getTemporalClient } from './temporalClient.js';
import { toPublicRun } from './toPublicRun.js';
import type { Run, StreamRun } from './types.js';

const sseHeaders = {
  'cache-control': 'no-cache',
  connection: 'keep-alive',
  'content-type': 'text/event-stream',
};

const encodeSse = (event: string, data: unknown): string => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

const runToSse = (run: Run): string => {
  const chunks = [
    encodeSse('status', {
      runId: run.runId,
      workflowId: run.workflowId,
      stepId: run.currentStep,
      status: run.status,
    }),
    ...(run.traces ?? []).map((trace) => encodeSse('trace', trace)),
  ];

  if (run.status === 'completed' || run.status === 'failed' || run.status === 'rejected') {
    chunks.push(
      encodeSse('result', {
        runId: run.runId,
        workflowId: run.workflowId,
        status: run.status,
        output: run.result ?? null,
      }),
    );
  }

  return chunks.join('');
};

export const streamRun: StreamRun = async (runId, options = {}) => {
  const registeredRun = getRegisteredRun(runId);

  if (!registeredRun) {
    return {
      body: encodeSse('error', { message: 'Not Found' }),
      headers: sseHeaders,
      statusCode: 404,
    };
  }

  let temporal = options.temporal;

  /* c8 ignore next 3 -- live Temporal connection is covered by temporalClient tests. */
  if (!temporal) {
    temporal = await getTemporalClient();
  }

  try {
    const run = await temporal.getRunState(registeredRun.tenantId, runId);

    return {
      body: runToSse(run ?? toPublicRun(registeredRun)),
      headers: sseHeaders,
    };
  } catch {
    return {
      body: runToSse(toPublicRun(registeredRun)),
      headers: sseHeaders,
    };
  }
};
