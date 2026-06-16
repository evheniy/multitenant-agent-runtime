import { NativeConnection } from '@temporalio/worker';
import type { NativeConnection as TemporalConnection } from '@temporalio/worker';
import { pause as defaultSleep } from '@vyriy/pause';

import type { WorkerEnvironment } from './types.js';

/** Opens a Temporal connection for the given frontend address. */
export type TemporalConnect = (options: { address: string }) => Promise<TemporalConnection>;

/** Delays for the given number of milliseconds (injectable for tests). */
export type Sleep = (ms: number) => Promise<void>;

/** Minimal logger used by the connection retry loop. */
export type WorkerLog = Pick<Console, 'log'>;

export type ConnectToTemporalOptions = {
  environment: WorkerEnvironment;
  connect?: TemporalConnect;
  sleep?: Sleep;
  log?: WorkerLog;
};

/** Connects to Temporal with retry behavior based on worker configuration. */
export type ConnectToTemporal = (options: ConnectToTemporalOptions) => Promise<TemporalConnection>;

/**
 * Connects to the Temporal frontend, retrying on failure up to
 * `environment.connectionAttempts` times with `environment.connectionRetryDelayMs`
 * between attempts. Rethrows the last error once attempts are exhausted.
 */
export const connectToTemporal: ConnectToTemporal = async ({
  environment,
  connect = (options) => NativeConnection.connect(options),
  sleep = defaultSleep,
  log = console,
}) => {
  for (let attempt = 1; attempt <= environment.connectionAttempts; attempt += 1) {
    try {
      return await connect({ address: environment.address });
    } catch (error) {
      if (attempt >= environment.connectionAttempts) {
        throw error;
      }

      log.log(`[worker] Temporal not reachable at ${environment.address}, retry ${attempt}...`);
      await sleep(environment.connectionRetryDelayMs);
    }
  }

  throw new Error('Temporal connection attempts must be greater than 0');
};
