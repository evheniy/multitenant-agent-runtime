import type { WorkerEnvironment, WorkerEnvironmentSource } from './types.js';

const defaultConnectionAttempts = 30;
const defaultConnectionRetryDelayMs = 2000;

const readPositiveInteger = (value: string | undefined, fallback: number): number => {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

/**
 * Reads and normalizes the Temporal worker configuration from an environment-like
 * source, applying defaults (`localhost:7233`, `agent-runs`, `default`, 30
 * attempts, 2000ms delay). Non-positive or invalid numeric values fall back to
 * their defaults.
 */
export const readWorkerEnvironment = (source: WorkerEnvironmentSource = process.env): WorkerEnvironment => ({
  address: source.TEMPORAL_ADDRESS ?? 'localhost:7233',
  taskQueue: source.TEMPORAL_TASK_QUEUE ?? 'agent-runs',
  namespace: source.TEMPORAL_NAMESPACE ?? 'default',
  connectionAttempts: readPositiveInteger(source.TEMPORAL_CONNECTION_ATTEMPTS, defaultConnectionAttempts),
  connectionRetryDelayMs: readPositiveInteger(source.TEMPORAL_CONNECTION_RETRY_DELAY_MS, defaultConnectionRetryDelayMs),
});
