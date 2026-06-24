/** Lifecycle status of a tenant agent run. */
export type AgentRunStatus = 'running' | 'waiting_approval' | 'completed' | 'rejected' | 'failed';

/** A single timestamped event in a run's timeline. */
export type AgentRunEvent = {
  at: string;
  message: string;
};

/** Langfuse-style trace event emitted by workflow steps. */
export type TraceEvent = {
  traceId: string;
  observationId: string;
  parentObservationId?: string;
  runId: string;
  workflowId: string;
  stepId: string;
  name: string;
  type: 'span' | 'generation' | 'event';
  status: 'started' | 'success' | 'error' | 'timeout';
  input?: unknown;
  output?: unknown;
  metadata?: Record<string, unknown>;
  startedAt: string;
  endedAt?: string;
};

/** A single tenant run. */
export type Run = {
  tenantId: string;
  runId: string;
  task: string;
  workflowId?: string;
  status: AgentRunStatus;
  currentStep?: string;
  draft?: string;
  review?: string;
  result?: unknown;
  events: AgentRunEvent[];
  traces?: TraceEvent[];
  createdAt: string;
  updatedAt: string;
};

/** Response body returned when a run is created (always starts `running`). */
export type CreateRunResponse = {
  tenantId: string;
  runId: string;
  workflowId: string;
  status: 'running' | 'started';
};

/** The list of runs for a tenant. */
export type RunList = {
  tenantId: string;
  runs: Run[];
};

/** Agent class registered in the tenant control plane. */
export type AgentType = 'lease' | 'generic';

/** Soft-delete lifecycle state for registered agents. */
export type AgentLifecycleState = 'active' | 'archived';

/** Status reported by an agent runtime heartbeat. */
export type ReportedAgentStatus = 'running' | 'idle' | 'error';

/** Status shown to API/UI consumers after heartbeat freshness is computed. */
export type ComputedAgentStatus = ReportedAgentStatus | 'stale' | 'unknown';

/** Tenant-scoped control-plane agent registration. */
export type Agent = {
  id: string;
  tenantId: string;
  name: string;
  type: AgentType;
  description?: string;
  lifecycleState: AgentLifecycleState;
  createdAt: string;
  updatedAt: string;
};

/** Runtime status snapshot for a registered tenant agent. */
export type AgentStatus = {
  agentId: string;
  tenantId: string;
  reportedStatus?: ReportedAgentStatus;
  computedStatus: ComputedAgentStatus;
  message?: string;
  lastHeartbeatAt?: string;
  updatedAt: string;
};

/** The list of registered active agents for a tenant. */
export type AgentList = {
  tenantId: string;
  agents: Agent[];
};

/**
 * The shape every handler returns: a Vyriy route result. `headers` and
 * `statusCode` are optional because the `@vyriy/handler` `api()` wrapper adds
 * default headers (including `content-type`) and a `200` status.
 */
export type HandlerResult = {
  body: string;
  headers?: Record<string, string>;
  statusCode?: number;
};

/** Input used to start an agent run workflow. */
export type AgentRunInput = {
  tenantId: string;
  runId: string;
  task: string;
  agents?: string[];
};

/** Identifier of a started workflow. */
export type StartedRun = {
  workflowId: string;
};

/**
 * Temporal-facing operations the handlers depend on. Injectable so handlers can
 * be tested without a live Temporal connection. `getRunState`/`approveRun`/
 * `rejectRun` resolve to `undefined` when the workflow state cannot be read.
 */
export type TenantRunTemporal = {
  startRun: (input: AgentRunInput) => Promise<StartedRun>;
  getRunState: (tenantId: string, runId: string) => Promise<Run | undefined>;
  approveRun: (tenantId: string, runId: string) => Promise<Run | undefined>;
  rejectRun: (tenantId: string, runId: string) => Promise<Run | undefined>;
};

/** Injectable handler dependencies (Temporal client, id generator) for tests. */
export type HandlerOptions = {
  temporal?: TenantRunTemporal;
  randomUUID?: () => string;
};

/** `GET /api/tenants/:tenantId/runs` — lists the runs for a tenant. */
export type ListTenantRuns = (tenantId: string, options?: HandlerOptions) => Promise<HandlerResult>;

/**
 * `POST /api/tenants/:tenantId/runs` — starts a run from a JSON body
 * `{ task }`. Responds `400` when the task is missing or empty.
 */
export type CreateTenantRun = (
  tenantId: string,
  body: string | null,
  options?: HandlerOptions,
) => Promise<HandlerResult>;

/** `POST /runs` — starts a run for the demo tenant from `{ input, agents }`. */
export type CreateRun = (body: string | null, options?: HandlerOptions) => Promise<HandlerResult>;

/**
 * `GET /api/tenants/:tenantId/runs/:runId` — returns one run, or `404` when the
 * run is unknown for the tenant.
 */
export type GetTenantRun = (tenantId: string, runId: string, options?: HandlerOptions) => Promise<HandlerResult>;

/** `GET /runs/:runId` — returns one run by run id across the demo registry. */
export type GetRun = (runId: string, options?: HandlerOptions) => Promise<HandlerResult>;

/** `GET /runs/:runId/stream` — returns a Server-Sent Events status snapshot. */
export type StreamRun = (runId: string, options?: HandlerOptions) => Promise<HandlerResult>;

/**
 * `POST /api/tenants/:tenantId/runs/:runId/approve` — approves a waiting run, or
 * `404` when the run is unknown for the tenant.
 */
export type ApproveTenantRun = (tenantId: string, runId: string, options?: HandlerOptions) => Promise<HandlerResult>;

/**
 * `POST /api/tenants/:tenantId/runs/:runId/reject` — rejects a waiting run, or
 * `404` when the run is unknown for the tenant.
 */
export type RejectTenantRun = (tenantId: string, runId: string, options?: HandlerOptions) => Promise<HandlerResult>;

/** `GET /api/tenants/:tenantId/agents` — lists active agents for a tenant. */
export type ListTenantAgents = (tenantId: string) => Promise<HandlerResult>;

/** `POST /api/tenants/:tenantId/agents` — creates a tenant-scoped agent. */
export type CreateTenantAgent = (
  tenantId: string,
  body: string | null,
  options?: { randomUUID?: () => string; now?: () => Date },
) => Promise<HandlerResult>;

/** `GET /api/tenants/:tenantId/agents/:agentId` — returns one tenant agent. */
export type GetTenantAgent = (tenantId: string, agentId: string) => Promise<HandlerResult>;

/** `PATCH /api/tenants/:tenantId/agents/:agentId` — updates mutable agent fields. */
export type UpdateTenantAgent = (
  tenantId: string,
  agentId: string,
  body: string | null,
  options?: { now?: () => Date },
) => Promise<HandlerResult>;

/** `DELETE /api/tenants/:tenantId/agents/:agentId/archive` — archives an agent. */
export type ArchiveTenantAgent = (
  tenantId: string,
  agentId: string,
  options?: { now?: () => Date },
) => Promise<HandlerResult>;

/** `GET /api/tenants/:tenantId/agents/:agentId/status` — returns computed runtime status. */
export type GetTenantAgentStatus = (
  tenantId: string,
  agentId: string,
  options?: { now?: () => Date },
) => Promise<HandlerResult>;

/** `POST /api/internal/tenants/:tenantId/agents/:agentId/status` — records an agent heartbeat. */
export type ReportTenantAgentStatus = (
  tenantId: string,
  agentId: string,
  body: string | null,
  options?: { now?: () => Date },
) => Promise<HandlerResult>;

/** Serve the OpenAPI document for the tenant/run endpoints. */
export type OpenApiDocument = () => Promise<HandlerResult>;

/** Serve the HTML page that renders the OpenAPI document with Scalar. */
export type ScalarPage = () => Promise<HandlerResult>;
