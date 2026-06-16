/** Builds the deterministic Temporal workflow id (`tenantId:runId`) for a run. */
export const createWorkflowId = (tenantId: string, runId: string): string => `${tenantId}:${runId}`;
