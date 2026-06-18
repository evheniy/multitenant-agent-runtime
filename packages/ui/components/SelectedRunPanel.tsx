import { formatEventTime } from '../formatEventTime.js';
import { colors, buttonBase, errorStyle, panel, primaryButton } from '../styles.js';
import { StatusBadge } from '../StatusBadge.js';
import type { AgentRun, AgentRunResult, RunDecision } from '../types.js';
import { Spinner } from './Spinner.js';

const textBlock = { whiteSpace: 'pre-wrap' as const, color: colors.muted, margin: 0 };
const subHeading = { margin: '0.5rem 0 0.25rem' };

/** Renders one labelled section of a structured run result, skipping empty values. */
const ResultField = ({ label, value }: { label: string; value: unknown }) => {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  return (
    <>
      <h4 style={subHeading}>{label}</h4>
      <pre style={textBlock}>{typeof value === 'string' ? value : JSON.stringify(value, null, 2)}</pre>
    </>
  );
};

/** Renders the finalizer's structured result as labelled per-field blocks. */
const ResultDetails = ({ result }: { result: AgentRunResult }) => (
  <div>
    <ResultField label="Plan" value={result.plan} />
    <ResultField label="Worker output" value={result.worker} />
    <ResultField label="Review" value={result.review} />
  </div>
);

export type SelectedRunPanelProps = {
  selectedRun: AgentRun | null;
  loadingRun: boolean;
  runError: string | null;
  actionError: string | null;
  acting: boolean;
  onDecision: (decision: RunDecision, runId: string) => void;
};

export const SelectedRunPanel = ({
  selectedRun,
  loadingRun,
  runError,
  actionError,
  acting,
  onDecision,
}: SelectedRunPanelProps) => {
  const waitingApproval = selectedRun?.status === 'waiting_approval';

  return (
    <section style={panel}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
          justifyContent: 'space-between',
        }}
      >
        <h2 style={{ margin: 0 }}>Selected run</h2>
        {loadingRun ? <Spinner label="Loading run" /> : null}
      </div>
      {!selectedRun ? (
        <p style={{ color: colors.muted }}>Select a run to see its details.</p>
      ) : (
        <div>
          {runError ? <p style={errorStyle}>{runError}</p> : null}
          <p style={{ margin: '0.75rem 0 0.25rem' }}>
            <strong>Tenant:</strong> {selectedRun.tenantId}
          </p>
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Run ID:</strong> <code style={{ color: colors.accent }}>{selectedRun.runId}</code>
          </p>
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Task:</strong> {selectedRun.task}
          </p>
          <p style={{ margin: '0.25rem 0' }}>
            <strong>Status:</strong> <StatusBadge status={selectedRun.status} />
          </p>

          {selectedRun.draft ? (
            <>
              <h3>Draft</h3>
              <p style={{ whiteSpace: 'pre-wrap', color: colors.muted }}>{selectedRun.draft}</p>
            </>
          ) : null}

          {selectedRun.result ? (
            <>
              <h3>Result</h3>
              {typeof selectedRun.result === 'string' ? (
                <p style={{ whiteSpace: 'pre-wrap', color: colors.muted }}>{selectedRun.result}</p>
              ) : (
                <ResultDetails result={selectedRun.result} />
              )}
            </>
          ) : null}

          {waitingApproval ? (
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
              <button
                type="button"
                onClick={() => onDecision('approve', selectedRun.runId)}
                disabled={acting}
                style={{ ...primaryButton, opacity: acting ? 0.65 : 1 }}
              >
                Approve
              </button>
              <button
                type="button"
                onClick={() => onDecision('reject', selectedRun.runId)}
                disabled={acting}
                style={{ ...buttonBase, opacity: acting ? 0.65 : 1 }}
              >
                Reject
              </button>
              {acting ? <Spinner label="Sending decision" /> : null}
            </div>
          ) : null}
          {actionError ? <p style={errorStyle}>{actionError}</p> : null}

          <h3>Events</h3>
          {selectedRun.events && selectedRun.events.length > 0 ? (
            <ul style={{ color: colors.muted }}>
              {selectedRun.events.map((event) => (
                <li key={`${event.at}-${event.message}`}>
                  {formatEventTime(event.at)} - {event.message}
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ color: colors.muted }}>No events yet.</p>
          )}
        </div>
      )}
    </section>
  );
};
