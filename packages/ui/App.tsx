import { GlobalStyles } from './components/GlobalStyles.js';
import { RunsPanel } from './components/RunsPanel.js';
import { SelectedRunPanel } from './components/SelectedRunPanel.js';
import { ServiceLinksPanel } from './components/ServiceLinksPanel.js';
import { Spinner } from './components/Spinner.js';
import { TaskForm } from './components/TaskForm.js';
import { TenantTabs } from './components/TenantTabs.js';
import { getHealthLabel } from './getHealthLabel.js';
import { useCockpit, type UseCockpitOptions } from './hooks/useCockpit.js';
import { colors } from './styles.js';

export type AppProps = UseCockpitOptions;

/**
 * Demo cockpit for the multi-tenant agent runtime. Shows API health, a tenant
 * tab selector, a task form, the tenant's runs, the selected run's details with
 * approve/reject actions and event log, and local service links. Polls the
 * selected run while its status is non-terminal. All dependencies (`api`,
 * `checkHealth`, `tenants`, `pollIntervalMs`) are injectable for testing.
 */
export const App = (props: AppProps) => {
  const cockpit = useCockpit(props);
  const healthLabel = getHealthLabel(cockpit.health);

  return (
    <>
      <GlobalStyles />
      <main
        style={{
          minHeight: '100vh',
          fontFamily: 'system-ui, sans-serif',
          background: colors.background,
          color: colors.text,
          lineHeight: 1.5,
        }}
      >
        <div style={{ maxWidth: '54rem', margin: '0 auto', padding: '2.5rem 1.5rem 3rem' }}>
          <h1 style={{ margin: 0 }}>Multi-tenant Agent Runtime PoC</h1>
          <p style={{ color: colors.muted }}>
            API status:{' '}
            <strong style={{ color: cockpit.health === 'error' ? colors.danger : colors.text }}>{healthLabel}</strong>{' '}
            {cockpit.health === 'loading' ? <Spinner label="Checking API" /> : null} (
            <code style={{ color: colors.accent }}>{cockpit.resolvedApiUrl}/healthcheck</code>)
          </p>

          <TenantTabs tenant={cockpit.tenant} tenants={cockpit.tenants} onTenantChange={cockpit.handleTenantChange} />

          <TaskForm
            task={cockpit.task}
            creating={cockpit.creating}
            createError={cockpit.createError}
            onTaskChange={cockpit.setTask}
            onCreate={() => void cockpit.handleCreate()}
          />

          <RunsPanel
            tenant={cockpit.tenant}
            runs={cockpit.runs}
            selectedRunId={cockpit.selectedRunId}
            loadingRuns={cockpit.loadingRuns}
            runsError={cockpit.runsError}
            onSelectRun={cockpit.selectRun}
          />

          <SelectedRunPanel
            selectedRun={cockpit.selectedRun}
            loadingRun={cockpit.loadingRun}
            runError={cockpit.runError}
            actionError={cockpit.actionError}
            acting={cockpit.acting}
            onDecision={(decision, runId) => void cockpit.handleDecision(decision, runId)}
          />

          <ServiceLinksPanel serviceLinks={cockpit.serviceLinks} />
        </div>
      </main>
    </>
  );
};
