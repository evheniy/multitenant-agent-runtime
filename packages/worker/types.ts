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
  agents?: string[];
};

/** Lifecycle status of a tenant agent run. */
export type AgentRunStatus = 'running' | 'waiting_approval' | 'completed' | 'rejected' | 'failed';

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
  workflowId: string;
  status: AgentRunStatus;
  currentStep: string;
  draft?: string;
  review?: string;
  result?: unknown;
  events: AgentRunEvent[];
  traces: TraceEvent[];
  createdAt: string;
  updatedAt: string;
};

/** Legacy mock agent task activity contract retained for compatibility. */
export type RunAgentTask = (input: AgentRunInput) => Promise<{ draft: string }>;

/** Trusted planner activity contract. */
export type PlanAgentTask = (input: AgentRunInput) => Promise<{ plan: string; agents: string[] }>;

export type SandboxExecutionInput = {
  runId: string;
  tenantId?: string;
  stepId: string;
  input: unknown;
  timeoutMs?: number;
};

export type SandboxExecutionResult = {
  stepId: string;
  status: 'success' | 'error' | 'timeout';
  output?: unknown;
  error?: string;
  startedAt: string;
  endedAt: string;
};

export interface SandboxRunner {
  execute(input: SandboxExecutionInput): Promise<SandboxExecutionResult>;
}

/** Untrusted worker-step activity contract. */
export type ExecuteSandboxedAgentStep = (input: SandboxExecutionInput) => Promise<SandboxExecutionResult>;

/** Trusted reviewer/evaluator activity contract. */
export type ReviewAgentResult = (input: {
  tenantId: string;
  runId: string;
  task: string;
  sandboxResult: SandboxExecutionResult;
}) => Promise<{ review: string; accepted: boolean }>;

/** Trusted finalizer activity contract. */
export type FinalizeAgentRun = (input: {
  tenantId: string;
  runId: string;
  task: string;
  plan: string;
  sandboxResult: SandboxExecutionResult;
  review: string;
}) => Promise<{ result: unknown }>;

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
