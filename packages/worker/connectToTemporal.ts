import { NativeConnection } from '@temporalio/worker';
import type { NativeConnection as TemporalConnection } from '@temporalio/worker';

import { sleep as defaultSleep } from './sleep.js';
import type { WorkerEnvironment } from './types.js';

export type TemporalConnect = (options: { address: string }) => Promise<TemporalConnection>;

export type Sleep = (ms: number) => Promise<void>;

export type WorkerLog = Pick<Console, 'log'>;

export type ConnectToTemporalOptions = {
  environment: WorkerEnvironment;
  connect?: TemporalConnect;
  sleep?: Sleep;
  log?: WorkerLog;
};

export const connectToTemporal = async ({
  environment,
  connect = (options) => NativeConnection.connect(options),
  sleep = defaultSleep,
  log = console,
}: ConnectToTemporalOptions): Promise<TemporalConnection> => {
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
