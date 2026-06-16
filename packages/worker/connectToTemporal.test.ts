import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { NativeConnection } from '@temporalio/worker';

import {
  connectToTemporal,
  type ConnectToTemporalOptions,
  type Sleep,
  type TemporalConnect,
  type WorkerLog,
} from './connectToTemporal.js';
import type { WorkerEnvironment } from './types.js';

const environment: WorkerEnvironment = {
  address: 'temporal:7233',
  taskQueue: 'agent-runs',
  namespace: 'default',
  connectionAttempts: 3,
  connectionRetryDelayMs: 25,
};

const resolveSleep = (ms: number) => Promise.resolve(ms).then(() => undefined);

const createOptions = (connect: TemporalConnect, sleep: Sleep, log: WorkerLog): ConnectToTemporalOptions => ({
  environment,
  connect,
  sleep,
  log,
});

describe('packages/worker/connectToTemporal.ts', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('connects to Temporal on the first attempt', async () => {
    const connection = {} as NativeConnection;
    const connect = jest.fn<TemporalConnect>().mockResolvedValue(connection);
    const sleep = jest.fn(resolveSleep);
    const log = { log: jest.fn() };
    const options = createOptions(connect, sleep, log);

    await expect(connectToTemporal(options)).resolves.toBe(connection);

    expect(connect).toHaveBeenCalledWith({ address: 'temporal:7233' });
    expect(sleep).not.toHaveBeenCalled();
    expect(log.log).not.toHaveBeenCalled();
  });

  it('uses NativeConnection.connect by default', async () => {
    const connection = {} as NativeConnection;
    const connect = jest.spyOn(NativeConnection, 'connect').mockResolvedValue(connection);

    await expect(connectToTemporal({ environment })).resolves.toBe(connection);

    expect(connect).toHaveBeenCalledWith({ address: 'temporal:7233' });
  });

  it('retries the initial Temporal connection', async () => {
    const connection = {} as NativeConnection;
    const connect = jest
      .fn<TemporalConnect>()
      .mockRejectedValueOnce(new Error('not yet'))
      .mockResolvedValue(connection);
    const sleep = jest.fn(resolveSleep);
    const log = { log: jest.fn() };
    const options = createOptions(connect, sleep, log);

    await expect(connectToTemporal(options)).resolves.toBe(connection);

    expect(connect).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(25);
    expect(log.log).toHaveBeenCalledWith('[worker] Temporal not reachable at temporal:7233, retry 1...');
  });

  it('logs retries to console by default', async () => {
    const connection = {} as NativeConnection;
    const connect = jest
      .fn<TemporalConnect>()
      .mockRejectedValueOnce(new Error('not yet'))
      .mockResolvedValue(connection);
    const log = jest.spyOn(console, 'log').mockImplementation(() => undefined);
    const retryEnvironment = {
      ...environment,
      connectionRetryDelayMs: 1,
    };

    await expect(connectToTemporal({ environment: retryEnvironment, connect })).resolves.toBe(connection);

    expect(log).toHaveBeenCalledWith('[worker] Temporal not reachable at temporal:7233, retry 1...');
  });

  it('throws after the configured final attempt', async () => {
    const error = new Error('still unavailable');
    const connect = jest.fn<TemporalConnect>().mockRejectedValue(error);
    const sleep = jest.fn(resolveSleep);
    const log = { log: jest.fn() };
    const options = createOptions(connect, sleep, log);

    await expect(connectToTemporal(options)).rejects.toBe(error);

    expect(connect).toHaveBeenCalledTimes(3);
    expect(sleep).toHaveBeenCalledTimes(2);
  });

  it('rejects invalid connection attempt counts', async () => {
    const connect = jest.fn<TemporalConnect>();
    const options = createOptions(connect, jest.fn(resolveSleep), { log: jest.fn() });

    await expect(
      connectToTemporal({
        ...options,
        environment: {
          ...environment,
          connectionAttempts: 0,
        },
      }),
    ).rejects.toThrow('Temporal connection attempts must be greater than 0');

    expect(connect).not.toHaveBeenCalled();
  });
});
