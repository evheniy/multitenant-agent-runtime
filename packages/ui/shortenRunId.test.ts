import { describe, expect, it } from '@jest/globals';

import { shortenRunId } from './shortenRunId.js';

describe('packages/ui/shortenRunId.ts', () => {
  it('truncates long run ids and appends an ellipsis', () => {
    expect(shortenRunId('0123456789abcdef')).toBe('01234567…');
  });

  it('returns short run ids unchanged', () => {
    expect(shortenRunId('short')).toBe('short');
  });

  it('honours a custom length', () => {
    expect(shortenRunId('0123456789', 4)).toBe('0123…');
  });
});
