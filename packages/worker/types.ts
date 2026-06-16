/** Input accepted by the placeholder workflow/activity. */
export type PlaceholderInput = {
  tenantId?: string;
  runId?: string;
};

/** Result returned by the placeholder workflow/activity. */
export type PlaceholderResult = {
  ok: true;
  tenantId: string;
  runId: string;
  message: string;
};

/** Placeholder activity contract for the PoC foundation. */
export type PlaceholderActivity = (input: PlaceholderInput) => Promise<PlaceholderResult>;

/** Placeholder workflow contract for the PoC foundation. */
export type PlaceholderWorkflow = PlaceholderActivity;

/** Input accepted by {@link AgentRunState}-producing run workflows. */
export type AgentRunInput = {
  tenantId: string;
  runId: string;
  task: string;
};

/** Lifecycle status of a tenant agent run. */
export type AgentRunStatus = 'running' | 'waiting_approval' | 'completed' | 'rejected' | 'failed';

/** A single timestamped event in a run's timeline. */
export type AgentRunEvent = {
  at: string;
  message: string;
};

/** Full queryable state of an agent run, including its event timeline. */
export type AgentRunState = {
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

/** Mock agent task activity contract. */
export type RunAgentTask = (input: AgentRunInput) => Promise<{ draft: string }>;

/** Tenant agent run workflow contract. */
export type AgentRunWorkflow = (input: AgentRunInput) => Promise<AgentRunState>;

/** Normalized worker runtime configuration. */
export type WorkerEnvironment = {
  address: string;
  taskQueue: string;
  namespace: string;
  connectionAttempts: number;
  connectionRetryDelayMs: number;
};

/** Environment-like source of worker configuration (defaults to `process.env`). */
export type WorkerEnvironmentSource = Partial<
  Record<
    | 'TEMPORAL_ADDRESS'
    | 'TEMPORAL_TASK_QUEUE'
    | 'TEMPORAL_NAMESPACE'
    | 'TEMPORAL_CONNECTION_ATTEMPTS'
    | 'TEMPORAL_CONNECTION_RETRY_DELAY_MS',
    string
  >
>;

/** Reads and normalizes worker runtime configuration. */
export type ReadWorkerEnvironment = (source?: WorkerEnvironmentSource) => WorkerEnvironment;
