import type { PlaceholderInput, PlaceholderResult } from './types.js';

/**
 * Placeholder activity for the PoC foundation.
 *
 * TODO: replace with real agent-run side effects (LLM calls, RAG, MCP, tool
 *       execution). Activities are where all non-deterministic work belongs.
 */
export const placeholderActivity = (input: PlaceholderInput): Promise<PlaceholderResult> => {
  const tenantId = input.tenantId ?? 'unknown';
  const runId = input.runId ?? 'unknown';

  return Promise.resolve({
    ok: true,
    tenantId,
    runId,
    message: `placeholder activity ran for tenant "${tenantId}" run "${runId}"`,
  });
};
