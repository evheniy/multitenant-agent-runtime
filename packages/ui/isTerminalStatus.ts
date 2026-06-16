import type { AgentRunStatus } from './types.js';

const terminalStatuses: ReadonlySet<AgentRunStatus> = new Set(['completed', 'rejected', 'failed']);

/**
 * A run status is terminal when no further progress is expected, so polling can
 * stop. `running` and `waiting_approval` are non-terminal.
 */
export const isTerminalStatus = (status: AgentRunStatus): boolean => terminalStatuses.has(status);
