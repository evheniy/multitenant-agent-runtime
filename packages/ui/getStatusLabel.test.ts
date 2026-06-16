import { describe, expect, it } from '@jest/globals';

import { getStatusLabel } from './getStatusLabel.js';
import type { AgentRunStatus } from './types.js';

describe('packages/ui/getStatusLabel.ts', () => {
  it('labels every known status', () => {
    expect(getStatusLabel('running')).toBe('running');
    expect(getStatusLabel('waiting_approval')).toBe('waiting approval');
    expect(getStatusLabel('completed')).toBe('completed');
    expect(getStatusLabel('rejected')).toBe('rejected');
    expect(getStatusLabel('failed')).toBe('failed');
  });

  it('falls back to the raw value for an unknown status', () => {
    expect(getStatusLabel('queued' as AgentRunStatus)).toBe('queued');
  });
});
