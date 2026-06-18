import { describe, expect, it } from '@jest/globals';

import { FirecrackerSandboxRunner } from './firecrackerSandboxRunner.js';

describe('packages/worker/firecrackerSandboxRunner.ts', () => {
  it('documents that local Firecracker execution is not enabled', async () => {
    await expect(
      new FirecrackerSandboxRunner().execute({
        runId: 'run-a',
        stepId: 'worker',
        input: {},
      }),
    ).resolves.toEqual(
      expect.objectContaining({
        stepId: 'worker',
        status: 'error',
        error: 'FirecrackerSandboxRunner is a production placeholder and is not enabled in the local demo.',
      }),
    );
  });
});
