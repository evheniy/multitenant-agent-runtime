import { describe, expect, it } from '@jest/globals';

import * as worker from './index.js';

describe('packages/worker/index.ts', () => {
  it('re-exports the public worker surface', () => {
    expect(Object.keys(worker).sort()).toEqual([
      'DockerSandboxRunner',
      'FirecrackerSandboxRunner',
      'GVisorSandboxRunner',
      'agentRunWorkflow',
      'approveRunSignal',
      'buildDockerSandboxArgs',
      'connectToTemporal',
      'createWorkerOptions',
      'executeSandboxedAgentStep',
      'finalizeAgentRun',
      'getRunStateQuery',
      'placeholderActivity',
      'placeholderWorkflow',
      'planAgentTask',
      'readWorkerEnvironment',
      'rejectRunSignal',
      'reviewAgentResult',
      'runAgentTask',
      'runWorker',
      'setSandboxRunnerForTests',
    ]);
  });
});
