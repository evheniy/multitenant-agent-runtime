/** API health state shown in the cockpit. */
export type HealthState = 'loading' | 'ok' | 'error';

/** A labelled link rendered in the local services list. */
export type ServiceLink = {
  label: string;
  href: string;
};

/** Lifecycle status of a tenant agent run. Mirrors the `@p/api` run status. */
export type AgentRunStatus = 'running' | 'waiting_approval' | 'completed' | 'rejected' | 'failed';

/** Human decision accepted by a waiting run. */
export type RunDecision = 'approve' | 'reject';

/** A single workflow event in a run's timeline. */
export type AgentRunEvent = {
  at: string;
  message: string;
};

/**
 * Structured result produced by the finalizer Activity. Older or human-approved
 * runs may instead carry a plain string, so consumers must handle both shapes.
 */
export type AgentRunResult = {
  task?: string;
  plan?: string;
  worker?: unknown;
  review?: string;
};

/** A tenant agent run as returned by the API. */
export type AgentRun = {
  tenantId: string;
  runId: string;
  task: string;
  status: AgentRunStatus;
  draft?: string;
  result?: string | AgentRunResult;
  events?: AgentRunEvent[];
  createdAt?: string;
  updatedAt?: string;
};

/** Response body of `GET /api/tenants/:tenantId/runs`. */
export type RunListResponse = {
  tenantId: string;
  runs: AgentRun[];
};

/** Response body of `POST /api/tenants/:tenantId/runs`. */
export type CreateRunResponse = {
  tenantId: string;
  runId: string;
  workflowId: string;
  status: 'running';
};

/**
 * Minimal request client shape used by the API client functions. Compatible
 * with the `@vyriy/request` `request` signature so it can be injected in tests.
 */
export type RunRequest = (input: RequestInfo | URL, init?: RequestInit | null) => Promise<unknown>;

/**
 * The set of API calls the cockpit needs. Injectable so the component can be
 * driven with mocks in tests without real network access.
 */
export type CockpitApi = {
  listTenantRuns: (apiUrl: string, tenantId: string) => Promise<AgentRun[]>;
  createTenantRun: (apiUrl: string, tenantId: string, task: string) => Promise<CreateRunResponse>;
  getTenantRun: (apiUrl: string, tenantId: string, runId: string) => Promise<AgentRun>;
  approveTenantRun: (apiUrl: string, tenantId: string, runId: string) => Promise<AgentRun>;
  rejectTenantRun: (apiUrl: string, tenantId: string, runId: string) => Promise<AgentRun>;
};

export type AgentType = 'lease' | 'generic';

export type ReportedAgentStatus = 'running' | 'idle' | 'error';

export type ComputedAgentStatus = ReportedAgentStatus | 'stale' | 'unknown';

export type Agent = {
  id: string;
  tenantId: string;
  name: string;
  type: AgentType;
  description?: string;
  lifecycleState: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
};

export type AgentStatus = {
  agentId: string;
  tenantId: string;
  reportedStatus?: ReportedAgentStatus;
  computedStatus: ComputedAgentStatus;
  message?: string;
  lastHeartbeatAt?: string;
  updatedAt: string;
};

export type AgentListResponse = {
  tenantId: string;
  agents: Agent[];
};

export type CreateAgentInput = {
  name: string;
  type: AgentType;
  description?: string;
};

export type UpdateAgentInput = Partial<CreateAgentInput>;

export type AgentRegistryApi = {
  listTenantAgents: (apiUrl: string, tenantId: string) => Promise<Agent[]>;
  createTenantAgent: (apiUrl: string, tenantId: string, input: CreateAgentInput) => Promise<Agent>;
  getTenantAgent: (apiUrl: string, tenantId: string, agentId: string) => Promise<Agent>;
  updateTenantAgent: (apiUrl: string, tenantId: string, agentId: string, input: UpdateAgentInput) => Promise<Agent>;
  archiveTenantAgent: (apiUrl: string, tenantId: string, agentId: string) => Promise<Agent>;
  getTenantAgentStatus: (apiUrl: string, tenantId: string, agentId: string) => Promise<AgentStatus>;
};
