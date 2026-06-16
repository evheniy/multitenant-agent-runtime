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
