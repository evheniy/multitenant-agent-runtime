import { shortenRunId } from '../shortenRunId.js';
import { colors, errorStyle, panel } from '../styles.js';
import { StatusBadge } from '../StatusBadge.js';
import type { AgentRun } from '../types.js';
import { Spinner } from './Spinner.js';

export type RunsPanelProps = {
  tenant: string;
  runs: readonly AgentRun[];
  selectedRunId: string | null;
  loadingRuns: boolean;
  runsError: string | null;
  onSelectRun: (run: AgentRun) => void;
};

export const RunsPanel = ({ tenant, runs, selectedRunId, loadingRuns, runsError, onSelectRun }: RunsPanelProps) => (
  <section style={panel}>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        justifyContent: 'space-between',
      }}
    >
      <h2 style={{ margin: 0 }}>Runs for {tenant}</h2>
      {loadingRuns ? <Spinner label="Loading runs" /> : null}
    </div>
    {runsError ? <p style={errorStyle}>{runsError}</p> : null}
    {runs.length === 0 && !runsError ? (
      <p style={{ color: colors.muted }}>No runs for this tenant yet.</p>
    ) : (
      <ul style={{ listStyle: 'none', padding: 0, margin: '1rem 0 0' }}>
        {runs.map((run) => (
          <li key={run.runId} style={{ marginBottom: '0.5rem' }}>
            <button
              type="button"
              onClick={() => onSelectRun(run)}
              aria-pressed={run.runId === selectedRunId}
              style={{
                width: '100%',
                textAlign: 'left',
                padding: '0.65rem 0.8rem',
                borderRadius: '0.375rem',
                border: run.runId === selectedRunId ? `2px solid ${colors.accent}` : `1px solid ${colors.border}`,
                background: run.runId === selectedRunId ? '#12304a' : '#0f172a',
                color: colors.text,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
              }}
            >
              <code style={{ color: colors.accent }}>{shortenRunId(run.runId)}</code>
              <StatusBadge status={run.status} />
              <span style={{ flex: 1, minWidth: 0 }}>{run.task}</span>
            </button>
          </li>
        ))}
      </ul>
    )}
  </section>
);
