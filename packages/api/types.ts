export type AgentRunStatus = 'running' | 'waiting_approval' | 'completed' | 'rejected' | 'failed';

export type AgentRunEvent = {
  at: string;
  message: string;
};

/** A single tenant run. */
export type Run = {
  tenantId: string;
  runId: string;
  task: string;
  status: AgentRunStatus;
  draft?: string;
  result?: string;
  events: AgentRunEvent[];
  createdAt: string;
  updatedAt: string;
};

export type CreateRunResponse = {
  tenantId: string;
  runId: string;
  workflowId: string;
  status: 'running';
};

/** The list of runs for a tenant. */
export type RunList = {
  tenantId: string;
  runs: Run[];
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

export type AgentRunInput = {
  tenantId: string;
  runId: string;
  task: string;
};

export type StartedRun = {
  workflowId: string;
};

export type TenantRunTemporal = {
  startRun: (input: AgentRunInput) => Promise<StartedRun>;
  getRunState: (tenantId: string, runId: string) => Promise<Run | undefined>;
  approveRun: (tenantId: string, runId: string) => Promise<Run | undefined>;
  rejectRun: (tenantId: string, runId: string) => Promise<Run | undefined>;
};

export type HandlerOptions = {
  temporal?: TenantRunTemporal;
  randomUUID?: () => string;
};

/** List the runs for a tenant. */
export type ListTenantRuns = (tenantId: string, options?: HandlerOptions) => Promise<HandlerResult>;

/** Create a run for a tenant. */
export type CreateTenantRun = (
  tenantId: string,
  body: string | null,
  options?: HandlerOptions,
) => Promise<HandlerResult>;

/** Get a single run for a tenant. */
export type GetTenantRun = (tenantId: string, runId: string, options?: HandlerOptions) => Promise<HandlerResult>;

/** Approve a waiting tenant run. */
export type ApproveTenantRun = (tenantId: string, runId: string, options?: HandlerOptions) => Promise<HandlerResult>;

/** Reject a waiting tenant run. */
export type RejectTenantRun = (tenantId: string, runId: string, options?: HandlerOptions) => Promise<HandlerResult>;

/** Serve the OpenAPI document for the tenant/run endpoints. */
export type OpenApiDocument = () => Promise<HandlerResult>;

/** Serve the HTML page that renders the OpenAPI document with Scalar. */
export type ScalarPage = () => Promise<HandlerResult>;
