import { describe, expect, it } from '@jest/globals';

import { toPublicRun } from './toPublicRun.js';

describe('packages/api/toPublicRun.ts', () => {
  it('omits absent optional fields from fallback runs', () => {
    expect(
      toPublicRun({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Task',
        status: 'running',
        events: [],
        createdAt: '2026-06-16T00:00:00.000Z',
        updatedAt: '2026-06-16T00:00:00.000Z',
      }),
    ).toEqual({
      tenantId: 'tenant-a',
      runId: 'run-a',
      task: 'Task',
      status: 'running',
      events: [],
      createdAt: '2026-06-16T00:00:00.000Z',
      updatedAt: '2026-06-16T00:00:00.000Z',
    });
  });

  it('preserves optional workflow, step, draft, review, result, and trace fields', () => {
    expect(
      toPublicRun({
        tenantId: 'tenant-a',
        runId: 'run-a',
        task: 'Task',
        workflowId: 'tenant-a:run-a',
        status: 'completed',
        currentStep: 'completed',
        draft: 'draft',
        review: 'review',
        result: { ok: true },
        events: [],
        traces: [
          {
            traceId: 'trace-run-a',
            observationId: 'worker-success',
            runId: 'run-a',
            workflowId: 'tenant-a:run-a',
            stepId: 'worker',
            name: 'worker.execute',
            type: 'generation',
            status: 'success',
            startedAt: '2026-06-16T00:00:00.000Z',
          },
        ],
        createdAt: '2026-06-16T00:00:00.000Z',
        updatedAt: '2026-06-16T00:00:00.000Z',
      }),
    ).toEqual({
      tenantId: 'tenant-a',
      runId: 'run-a',
      task: 'Task',
      workflowId: 'tenant-a:run-a',
      status: 'completed',
      currentStep: 'completed',
      draft: 'draft',
      review: 'review',
      result: { ok: true },
      events: [],
      traces: [
        {
          traceId: 'trace-run-a',
          observationId: 'worker-success',
          runId: 'run-a',
          workflowId: 'tenant-a:run-a',
          stepId: 'worker',
          name: 'worker.execute',
          type: 'generation',
          status: 'success',
          startedAt: '2026-06-16T00:00:00.000Z',
        },
      ],
      createdAt: '2026-06-16T00:00:00.000Z',
      updatedAt: '2026-06-16T00:00:00.000Z',
    });
  });
});
