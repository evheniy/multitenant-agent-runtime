import { describe, expect, it } from '@jest/globals';

import { isTerminalStatus } from './isTerminalStatus.js';

describe('packages/ui/isTerminalStatus.ts', () => {
  it('treats completed, rejected, and failed as terminal', () => {
    expect(isTerminalStatus('completed')).toBe(true);
    expect(isTerminalStatus('rejected')).toBe(true);
    expect(isTerminalStatus('failed')).toBe(true);
  });

  it('treats running and waiting_approval as non-terminal', () => {
    expect(isTerminalStatus('running')).toBe(false);
    expect(isTerminalStatus('waiting_approval')).toBe(false);
  });
});
