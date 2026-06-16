import { describe, expect, it, jest } from '@jest/globals';

const placeholderWorkflowMock = jest.fn();
const agentRunWorkflowMock = jest.fn();
const approveRunSignalMock = 'approveRun';
const rejectRunSignalMock = 'rejectRun';
const getRunStateQueryMock = 'getRunState';

jest.mock('../../packages/worker/workflows.js', () => ({
  agentRunWorkflow: agentRunWorkflowMock,
  approveRunSignal: approveRunSignalMock,
  getRunStateQuery: getRunStateQueryMock,
  placeholderWorkflow: placeholderWorkflowMock,
  rejectRunSignal: rejectRunSignalMock,
}));

describe('workspaces/worker/workflows.ts', () => {
  it('re-exports package workflows for Temporal bundling', async () => {
    const workflows = await import('./workflows.js');

    expect(workflows.placeholderWorkflow).toBe(placeholderWorkflowMock);
    expect(workflows.agentRunWorkflow).toBe(agentRunWorkflowMock);
    expect(workflows.approveRunSignal).toBe(approveRunSignalMock);
    expect(workflows.rejectRunSignal).toBe(rejectRunSignalMock);
    expect(workflows.getRunStateQuery).toBe(getRunStateQueryMock);
  });
});
