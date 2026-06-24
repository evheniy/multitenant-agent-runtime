import { AgentStatusBadge } from '../AgentStatusBadge.js';
import { colors, errorStyle, inputStyle, panel, primaryButton, buttonBase } from '../styles.js';
import type { Agent, AgentStatus, AgentType } from '../types.js';
import { Spinner } from './Spinner.js';

export type AgentsPanelProps = {
  tenant: string;
  agents: readonly Agent[];
  statuses: Record<string, AgentStatus>;
  selectedAgent: Agent | null;
  selectedAgentId: string | null;
  name: string;
  type: AgentType;
  description: string;
  loadingAgents: boolean;
  creating: boolean;
  acting: boolean;
  agentsError: string | null;
  createError: string | null;
  actionError: string | null;
  onNameChange: (value: string) => void;
  onTypeChange: (value: AgentType) => void;
  onDescriptionChange: (value: string) => void;
  onCreate: () => void;
  onSelectAgent: (agent: Agent) => void;
  onArchiveAgent: (agentId: string) => void;
};

const heartbeatLabel = (status: AgentStatus | undefined) => status?.lastHeartbeatAt ?? 'never';

export const AgentsPanel = ({
  tenant,
  agents,
  statuses,
  selectedAgent,
  selectedAgentId,
  name,
  type,
  description,
  loadingAgents,
  creating,
  acting,
  agentsError,
  createError,
  actionError,
  onNameChange,
  onTypeChange,
  onDescriptionChange,
  onCreate,
  onSelectAgent,
  onArchiveAgent,
}: AgentsPanelProps) => (
  <>
    <section style={panel}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
        }}
      >
        <h2 style={{ margin: 0 }}>Agent Registry for {tenant}</h2>
        {loadingAgents ? <Spinner label="Loading agents" /> : null}
      </div>
      <p style={{ color: colors.muted, marginBottom: 0 }}>
        Demo authenticated session: tenant tabs scope registered agents until WorkOS organization mapping is added.
      </p>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(12rem, 1fr) 9rem',
          gap: '0.75rem',
          marginTop: '1rem',
        }}
      >
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          <span>Name</span>
          <input
            aria-label="Agent name"
            value={name}
            onChange={(event) => onNameChange(event.currentTarget.value)}
            style={inputStyle}
          />
        </label>
        <label style={{ display: 'grid', gap: '0.25rem' }}>
          <span>Type</span>
          <select
            aria-label="Agent type"
            value={type}
            onChange={(event) => onTypeChange(event.currentTarget.value as AgentType)}
            style={inputStyle}
          >
            <option value="lease">lease</option>
            <option value="generic">generic</option>
          </select>
        </label>
      </div>
      <label style={{ display: 'grid', gap: '0.25rem', marginTop: '0.75rem' }}>
        <span>Description</span>
        <input
          aria-label="Agent description"
          value={description}
          onChange={(event) => onDescriptionChange(event.currentTarget.value)}
          style={inputStyle}
        />
      </label>
      <button
        type="button"
        onClick={onCreate}
        disabled={creating}
        style={{ ...primaryButton, marginTop: '0.75rem' }}
        aria-label="Create agent"
      >
        {creating ? 'Creating agent...' : 'Create agent'}
      </button>
      {createError ? <p style={errorStyle}>{createError}</p> : null}
      {agentsError ? <p style={errorStyle}>{agentsError}</p> : null}
    </section>

    <section style={panel}>
      <h2 style={{ marginTop: 0 }}>Agents</h2>
      {agents.length === 0 && !agentsError ? (
        <p style={{ color: colors.muted }}>No active agents for this tenant yet.</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {agents.map((agent) => {
            const status = statuses[agent.id];

            return (
              <li key={agent.id} style={{ marginBottom: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => onSelectAgent(agent)}
                  aria-pressed={agent.id === selectedAgentId}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '0.65rem 0.8rem',
                    borderRadius: '0.375rem',
                    border: agent.id === selectedAgentId ? `2px solid ${colors.accent}` : `1px solid ${colors.border}`,
                    background: agent.id === selectedAgentId ? '#12304a' : '#0f172a',
                    color: colors.text,
                    cursor: 'pointer',
                    display: 'grid',
                    gridTemplateColumns: 'minmax(9rem, 1fr) 5rem 5rem minmax(8rem, 1fr)',
                    gap: '0.75rem',
                    alignItems: 'center',
                  }}
                >
                  <strong>{agent.name}</strong>
                  <code style={{ color: colors.accent }}>{agent.type}</code>
                  <AgentStatusBadge status={status?.computedStatus ?? 'unknown'} />
                  <span style={{ color: colors.muted }}>heartbeat: {heartbeatLabel(status)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>

    <section style={panel}>
      <h2 style={{ marginTop: 0 }}>Agent details</h2>
      {selectedAgent ? (
        <>
          <p>
            <strong>{selectedAgent.name}</strong> <code style={{ color: colors.accent }}>{selectedAgent.type}</code>
          </p>
          <p style={{ color: colors.muted }}>{selectedAgent.description || 'No description.'}</p>
          <p>
            Status: <AgentStatusBadge status={statuses[selectedAgent.id]?.computedStatus ?? 'unknown'} /> Last
            heartbeat: {heartbeatLabel(statuses[selectedAgent.id])}
          </p>
          {actionError ? <p style={errorStyle}>{actionError}</p> : null}
          <button
            type="button"
            onClick={() => onArchiveAgent(selectedAgent.id)}
            disabled={acting}
            style={buttonBase}
            aria-label="Archive agent"
          >
            {acting ? 'Archiving...' : 'Archive agent'}
          </button>
        </>
      ) : (
        <p style={{ color: colors.muted }}>Select an agent to see its details.</p>
      )}
    </section>
  </>
);
