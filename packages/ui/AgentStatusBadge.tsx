import { colors } from './styles.js';
import type { ComputedAgentStatus } from './types.js';

const labels: Record<ComputedAgentStatus, string> = {
  running: 'running',
  idle: 'idle',
  error: 'error',
  stale: 'stale',
  unknown: 'unknown',
};

const backgrounds: Record<ComputedAgentStatus, string> = {
  running: '#0f766e',
  idle: '#475569',
  error: '#991b1b',
  stale: '#92400e',
  unknown: '#334155',
};

export type AgentStatusBadgeProps = {
  status: ComputedAgentStatus;
};

/** Small visual label for control-plane agent runtime status. */
export const AgentStatusBadge = ({ status }: AgentStatusBadgeProps) => (
  <span
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      borderRadius: '999px',
      padding: '0.1rem 0.5rem',
      fontSize: '0.75rem',
      fontWeight: 700,
      background: backgrounds[status],
      color: colors.text,
      whiteSpace: 'nowrap',
    }}
  >
    {labels[status]}
  </span>
);
