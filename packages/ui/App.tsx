import { useCallback, useEffect, useState } from 'react';

import { checkApiHealth } from './checkApiHealth.js';
import { cockpitApi } from './cockpitApi.js';
import { createServiceLinks } from './createServiceLinks.js';
import { errorMessage } from './errorMessage.js';
import { formatEventTime } from './formatEventTime.js';
import { getHealthLabel } from './getHealthLabel.js';
import { isTerminalStatus } from './isTerminalStatus.js';
import { shortenRunId } from './shortenRunId.js';
import { StatusBadge } from './StatusBadge.js';
import { tenants as defaultTenants } from './tenants.js';
import type { AgentRun, CockpitApi, HealthState, ServiceLink } from './types.js';

export type AppProps = {
  apiUrl?: string;
  checkHealth?: (apiUrl: string) => Promise<void>;
  serviceLinks?: readonly ServiceLink[];
  api?: CockpitApi;
  tenants?: readonly string[];
  pollIntervalMs?: number;
};

const defaultApiUrl = 'http://localhost:4000';
const defaultTask = 'Prepare customer report';

const panel = {
  border: '1px solid #d1d5db',
  borderRadius: '0.5rem',
  padding: '1rem 1.25rem',
  marginTop: '1.5rem',
} as const;

/**
 * Demo cockpit for the multi-tenant agent runtime. Shows API health, a tenant
 * selector, a task form, the tenant's runs, the selected run's details with
 * approve/reject actions and event log, and local service links. Polls the
 * selected run while its status is non-terminal. All dependencies (`api`,
 * `checkHealth`, `tenants`, `pollIntervalMs`) are injectable for testing.
 */
export const App = ({
  apiUrl = defaultApiUrl,
  checkHealth = checkApiHealth,
  serviceLinks,
  api = cockpitApi,
  tenants = defaultTenants,
  pollIntervalMs = 1500,
}: AppProps) => {
  const resolvedApiUrl = apiUrl ?? defaultApiUrl;
  const resolvedServiceLinks = serviceLinks ?? createServiceLinks(resolvedApiUrl);

  const [health, setHealth] = useState<HealthState>('loading');
  const [tenant, setTenant] = useState(tenants[0]);
  const [task, setTask] = useState(defaultTask);
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [runsError, setRunsError] = useState<string | null>(null);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [selectedRun, setSelectedRun] = useState<AgentRun | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [acting, setActing] = useState(false);

  useEffect(() => {
    void checkHealth(resolvedApiUrl).then(
      () => setHealth('ok'),
      () => setHealth('error'),
    );
  }, [resolvedApiUrl, checkHealth]);

  const [runsRefresh, setRunsRefresh] = useState(0);
  const [runRefresh, setRunRefresh] = useState(0);
  const selectedStatus = selectedRun?.status;

  // Reload the runs list whenever the tenant changes or a refresh is requested.
  useEffect(() => {
    let active = true;

    void api.listTenantRuns(resolvedApiUrl, tenant).then(
      (nextRuns) => {
        if (active) {
          setRuns(nextRuns);
          setRunsError(null);
        }
      },
      (error: unknown) => {
        if (active) {
          setRuns([]);
          setRunsError(errorMessage(error, 'Failed to load runs'));
        }
      },
    );

    return () => {
      active = false;
    };
  }, [
    api,
    resolvedApiUrl,
    tenant,
    runsRefresh,
  ]);

  // Load the selected run's details when the selection or a refresh changes.
  useEffect(() => {
    if (!selectedRunId) {
      return;
    }

    let active = true;

    void api.getTenantRun(resolvedApiUrl, tenant, selectedRunId).then(
      (run) => {
        if (active) {
          setSelectedRun(run);
          setRunError(null);
          setRuns((current) => current.map((item) => (item.runId === run.runId ? run : item)));
        }
      },
      (error: unknown) => {
        if (active) {
          setRunError(errorMessage(error, 'Failed to load run'));
        }
      },
    );

    return () => {
      active = false;
    };
  }, [
    api,
    resolvedApiUrl,
    tenant,
    selectedRunId,
    runRefresh,
  ]);

  // Poll the selected run while its status is non-terminal by requesting a
  // refresh on each tick. The refresh re-runs the load effect above.
  useEffect(() => {
    if (!selectedRunId || pollIntervalMs <= 0) {
      return;
    }

    if (selectedStatus && isTerminalStatus(selectedStatus)) {
      return;
    }

    const timer = setInterval(() => setRunRefresh((value) => value + 1), pollIntervalMs);

    return () => clearInterval(timer);
  }, [selectedRunId, selectedStatus, pollIntervalMs]);

  // Switching tenant clears the previous tenant's selection so its run cannot
  // leak into the new tenant's view.
  const handleTenantChange = (next: string) => {
    setTenant(next);
    setSelectedRunId(null);
    setSelectedRun(null);
    setRunError(null);
    setActionError(null);
  };

  const handleCreate = useCallback(async () => {
    setCreating(true);
    setCreateError(null);

    try {
      const created = await api.createTenantRun(resolvedApiUrl, tenant, task.trim());
      setSelectedRunId(created.runId);
      setRunsRefresh((value) => value + 1);
    } catch (error) {
      setCreateError(errorMessage(error, 'Failed to create run'));
    } finally {
      setCreating(false);
    }
  }, [
    api,
    resolvedApiUrl,
    tenant,
    task,
  ]);

  const handleDecision = useCallback(
    async (decision: 'approve' | 'reject', runId: string) => {
      setActing(true);
      setActionError(null);

      try {
        const run =
          decision === 'approve'
            ? await api.approveTenantRun(resolvedApiUrl, tenant, runId)
            : await api.rejectTenantRun(resolvedApiUrl, tenant, runId);
        setSelectedRun(run);
        setRunsRefresh((value) => value + 1);
      } catch (error) {
        setActionError(errorMessage(error, `Failed to ${decision} run`));
      } finally {
        setActing(false);
      }
    },
    [api, resolvedApiUrl, tenant],
  );

  const healthLabel = getHealthLabel(health);
  const waitingApproval = selectedRun?.status === 'waiting_approval';

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: '48rem',
        margin: '3rem auto',
        padding: '0 1.5rem',
        lineHeight: 1.5,
      }}
    >
      <h1>Multi-tenant Agent Runtime PoC</h1>
      <p>
        API status: <strong>{healthLabel}</strong> (<code>{resolvedApiUrl}/healthcheck</code>)
      </p>

      <section style={panel}>
        <label>
          <strong>Tenant:</strong>{' '}
          <select value={tenant} onChange={(event) => handleTenantChange(event.target.value)} aria-label="Tenant">
            {tenants.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section style={panel}>
        <label htmlFor="task-input">
          <strong>Task:</strong>
        </label>
        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
          <input
            id="task-input"
            value={task}
            onChange={(event) => setTask(event.target.value)}
            style={{ flex: 1, padding: '0.4rem 0.6rem' }}
          />
          <button type="button" onClick={() => void handleCreate()} disabled={creating || !task.trim()}>
            {creating ? 'Starting…' : 'Start Agent Run'}
          </button>
        </div>
        {createError ? <p style={{ color: '#b91c1c' }}>{createError}</p> : null}
      </section>

      <section style={panel}>
        <h2 style={{ marginTop: 0 }}>Runs for {tenant}</h2>
        {runsError ? <p style={{ color: '#b91c1c' }}>{runsError}</p> : null}
        {runs.length === 0 && !runsError ? (
          <p>No runs for this tenant yet.</p>
        ) : (
          <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {runs.map((run) => (
              <li key={run.runId} style={{ marginBottom: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setSelectedRunId(run.runId)}
                  aria-pressed={run.runId === selectedRunId}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '0.375rem',
                    border: run.runId === selectedRunId ? '2px solid #1d4ed8' : '1px solid #d1d5db',
                    background: '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <code>{shortenRunId(run.runId)}</code>
                  <StatusBadge status={run.status} />
                  <span style={{ flex: 1 }}>{run.task}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section style={panel}>
        <h2 style={{ marginTop: 0 }}>Selected run</h2>
        {!selectedRunId ? (
          <p>Select a run to see its details.</p>
        ) : runError ? (
          <p style={{ color: '#b91c1c' }}>{runError}</p>
        ) : !selectedRun ? (
          <p>Loading run…</p>
        ) : (
          <div>
            <p style={{ margin: '0.25rem 0' }}>
              <strong>Tenant:</strong> {selectedRun.tenantId}
            </p>
            <p style={{ margin: '0.25rem 0' }}>
              <strong>Run ID:</strong> <code>{selectedRun.runId}</code>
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
                <p style={{ whiteSpace: 'pre-wrap' }}>{selectedRun.draft}</p>
              </>
            ) : null}

            {selectedRun.result ? (
              <>
                <h3>Result</h3>
                <p style={{ whiteSpace: 'pre-wrap' }}>{selectedRun.result}</p>
              </>
            ) : null}

            {waitingApproval ? (
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => void handleDecision('approve', selectedRun.runId)}
                  disabled={acting}
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => void handleDecision('reject', selectedRun.runId)}
                  disabled={acting}
                >
                  Reject
                </button>
              </div>
            ) : null}
            {actionError ? <p style={{ color: '#b91c1c' }}>{actionError}</p> : null}

            <h3>Events</h3>
            {selectedRun.events && selectedRun.events.length > 0 ? (
              <ul>
                {selectedRun.events.map((event) => (
                  <li key={`${event.at}-${event.message}`}>
                    {formatEventTime(event.at)} - {event.message}
                  </li>
                ))}
              </ul>
            ) : (
              <p>No events yet.</p>
            )}
          </div>
        )}
      </section>

      <section style={panel}>
        <h2 style={{ marginTop: 0 }}>Local services</h2>
        <ul>
          {resolvedServiceLinks.map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noreferrer">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
};
