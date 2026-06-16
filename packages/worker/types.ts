export type PlaceholderInput = {
  tenantId?: string;
  runId?: string;
};

export type PlaceholderResult = {
  ok: true;
  tenantId: string;
  runId: string;
  message: string;
};

export type AgentRunInput = {
  tenantId: string;
  runId: string;
  task: string;
};

export type AgentRunStatus = 'running' | 'waiting_approval' | 'completed' | 'rejected' | 'failed';

export type AgentRunEvent = {
  at: string;
  message: string;
};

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

export type RunAgentTaskInput = {
  tenantId: string;
  runId: string;
  task: string;
};

export type RunAgentTaskResult = {
  draft: string;
};

export type WorkerEnvironment = {
  address: string;
  taskQueue: string;
  namespace: string;
  connectionAttempts: number;
  connectionRetryDelayMs: number;
};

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
