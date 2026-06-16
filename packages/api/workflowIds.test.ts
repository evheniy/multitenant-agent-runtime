import { describe, expect, it } from '@jest/globals';

import { createWorkflowId } from './workflowIds.js';

describe('packages/api/workflowIds.ts', () => {
  it('includes the tenant id in workflow ids', () => {
    expect(createWorkflowId('tenant-a', 'run-a')).toBe('tenant-a:run-a');
  });
});
