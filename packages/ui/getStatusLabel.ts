import type { AgentRunStatus } from './types.js';

const labels: Record<AgentRunStatus, string> = {
  running: 'running',
  waiting_approval: 'waiting approval',
  completed: 'completed',
  rejected: 'rejected',
  failed: 'failed',
};

/** Human-readable label for a run status badge. */
export const getStatusLabel = (status: AgentRunStatus): string => labels[status] ?? status;
