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

/** Input accepted by the (mock) agent task activity. */
export type RunAgentTaskInput = {
  tenantId: string;
  runId: string;
  task: string;
};

/** Draft result returned by the (mock) agent task activity. */
export type RunAgentTaskResult = {
  draft: string;
};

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
