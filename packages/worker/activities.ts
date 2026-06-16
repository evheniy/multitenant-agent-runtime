import type { PlaceholderActivity, RunAgentTask } from './types.js';

/**
 * Placeholder activity for the PoC foundation.
 *
 * TODO: replace with real agent-run side effects (LLM calls, RAG, MCP, tool
 *       execution). Activities are where all non-deterministic work belongs.
 */
export const placeholderActivity: PlaceholderActivity = (input) => {
  const tenantId = input.tenantId ?? 'unknown';
  const runId = input.runId ?? 'unknown';

  return Promise.resolve({
    ok: true,
    tenantId,
    runId,
    message: `placeholder activity ran for tenant "${tenantId}" run "${runId}"`,
  });
};

/**
 * Mock agent task activity for the first Temporal-backed run flow.
 *
 * TODO: replace with isolated agent runner work. This is where future LLM,
 *       RAG, MCP, and tool side effects belong.
 */
export const runAgentTask: RunAgentTask = ({ tenantId, runId, task }) =>
  Promise.resolve({
    draft: `Draft result for tenant "${tenantId}" run "${runId}" task "${task}".`,
  });
