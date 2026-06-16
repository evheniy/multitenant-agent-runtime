import { getStatusLabel } from './getStatusLabel.js';
import type { AgentRunStatus } from './types.js';

const colors: Record<AgentRunStatus, string> = {
  running: '#1d4ed8',
  waiting_approval: '#b45309',
  completed: '#15803d',
  rejected: '#b91c1c',
  failed: '#b91c1c',
};

export type StatusBadgeProps = {
  status: AgentRunStatus;
};

/** Small colored badge that displays a run status. */
export const StatusBadge = ({ status }: StatusBadgeProps) => (
  <span
    style={{
      display: 'inline-block',
      padding: '0.1rem 0.5rem',
      borderRadius: '999px',
      fontSize: '0.8rem',
      fontWeight: 600,
      color: '#ffffff',
      backgroundColor: colors[status] ?? '#4b5563',
    }}
  >
    {getStatusLabel(status)}
  </span>
);
