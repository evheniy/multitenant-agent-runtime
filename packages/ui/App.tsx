import { useState } from 'react';

import { agentRegistryApi } from './agentRegistryApi.js';
import { GlobalStyles } from './components/GlobalStyles.js';
import { AgentsPanel } from './components/AgentsPanel.js';
import { RunsPanel } from './components/RunsPanel.js';
import { SelectedRunPanel } from './components/SelectedRunPanel.js';
import { ServiceLinksPanel } from './components/ServiceLinksPanel.js';
import { Spinner } from './components/Spinner.js';
import { TaskForm } from './components/TaskForm.js';
import { TenantTabs } from './components/TenantTabs.js';
import { getHealthLabel } from './getHealthLabel.js';
import { useAgents } from './hooks/useAgents.js';
import { useCockpit, type UseCockpitOptions } from './hooks/useCockpit.js';
import { buttonBase, colors } from './styles.js';
import type { AgentRegistryApi } from './types.js';

export type AppProps = UseCockpitOptions & {
  agentApi?: AgentRegistryApi;
  agentPollIntervalMs?: number;
};

/**
 * Demo cockpit for the multi-tenant agent runtime. Shows API health, a tenant
 * tab selector, a task form, the tenant's runs, the selected run's details with
 * approve/reject actions and event log, and local service links. Polls the
 * selected run while its status is non-terminal. All dependencies (`api`,
 * `checkHealth`, `tenants`, `pollIntervalMs`) are injectable for testing.
 */
export const App = (props: AppProps) => {
  const cockpit = useCockpit(props);
  const agents = useAgents({
    apiUrl: cockpit.resolvedApiUrl,
    tenant: cockpit.tenant,
    api: props.agentApi ?? agentRegistryApi,
    pollIntervalMs: props.agentPollIntervalMs ?? 4000,
  });
  const healthLabel = getHealthLabel(cockpit.health);
  const [section, setSection] = useState<'runs' | 'agents'>('runs');

  const handleTenantChange = (tenant: string) => {
    cockpit.handleTenantChange(tenant);
    agents.resetForTenant();
  };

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

          <TenantTabs tenant={cockpit.tenant} tenants={cockpit.tenants} onTenantChange={handleTenantChange} />

          <nav style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }} aria-label="Console sections">
            <button
              type="button"
              onClick={() => setSection('runs')}
              aria-pressed={section === 'runs'}
              style={{ ...buttonBase, background: section === 'runs' ? colors.accentStrong : colors.panelSoft }}
            >
              Runs / Cockpit
            </button>
            <button
              type="button"
              onClick={() => setSection('agents')}
              aria-pressed={section === 'agents'}
              style={{ ...buttonBase, background: section === 'agents' ? colors.accentStrong : colors.panelSoft }}
            >
              Agents
            </button>
          </nav>

          {section === 'runs' ? (
            <>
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
            </>
          ) : (
            <AgentsPanel
              tenant={cockpit.tenant}
              agents={agents.agents}
              statuses={agents.statuses}
              selectedAgent={agents.selectedAgent}
              selectedAgentId={agents.selectedAgentId}
              name={agents.name}
              type={agents.type}
              description={agents.description}
              loadingAgents={agents.loadingAgents}
              creating={agents.creating}
              acting={agents.acting}
              agentsError={agents.agentsError}
              createError={agents.createError}
              actionError={agents.actionError}
              onNameChange={agents.setName}
              onTypeChange={agents.setType}
              onDescriptionChange={agents.setDescription}
              onCreate={() => void agents.createAgent()}
              onSelectAgent={agents.selectAgent}
              onArchiveAgent={(agentId) => void agents.archiveAgent(agentId)}
            />
          )}

          <ServiceLinksPanel serviceLinks={cockpit.serviceLinks} />
        </div>
      </main>
    </>
  );
};
