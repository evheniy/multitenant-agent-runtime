import { describe, expect, it, jest } from '@jest/globals';

import type { PlaceholderInput, PlaceholderResult } from './types.js';

const placeholderActivityMock = jest.fn<(input: PlaceholderInput) => Promise<PlaceholderResult>>();

jest.mock('@temporalio/workflow', () => ({
  proxyActivities: jest.fn(() => ({
    placeholderActivity: placeholderActivityMock,
  })),
}));

describe('packages/worker/workflows.ts', () => {
  it('runs the placeholder activity and returns its result', async () => {
    placeholderActivityMock.mockResolvedValue({
      ok: true,
      tenantId: 'tenant-a',
      runId: 'run-a',
      message: 'done',
    });

    const { placeholderWorkflow } = await import('./workflows.js');

    await expect(placeholderWorkflow({ tenantId: 'tenant-a', runId: 'run-a' })).resolves.toEqual({
      ok: true,
      tenantId: 'tenant-a',
      runId: 'run-a',
      message: 'done',
    });
    expect(placeholderActivityMock).toHaveBeenCalledWith({
      tenantId: 'tenant-a',
      runId: 'run-a',
    });
  });
});
