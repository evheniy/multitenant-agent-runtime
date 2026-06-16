import { describe, expect, it } from '@jest/globals';

import * as worker from './index.js';

describe('packages/worker/index.ts', () => {
  it('re-exports the public worker surface', () => {
    expect(Object.keys(worker).sort()).toEqual([
      'agentRunWorkflow',
      'approveRunSignal',
      'connectToTemporal',
      'createWorkerOptions',
      'getRunStateQuery',
      'placeholderActivity',
      'placeholderWorkflow',
      'readWorkerEnvironment',
      'rejectRunSignal',
      'runAgentTask',
      'runWorker',
      'sleep',
    ]);
  });
});
