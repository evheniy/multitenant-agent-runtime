import { describe, expect, it, jest } from '@jest/globals';

const placeholderWorkflowMock = jest.fn();

jest.mock('../../packages/worker/workflows.js', () => ({
  placeholderWorkflow: placeholderWorkflowMock,
}));

describe('workspaces/worker/workflows.ts', () => {
  it('re-exports package workflows for Temporal bundling', async () => {
    const workflows = await import('./workflows.js');

    expect(workflows.placeholderWorkflow).toBe(placeholderWorkflowMock);
  });
});
