import { describe, expect, it } from '@jest/globals';

import { formatEventTime } from './formatEventTime.js';

describe('packages/ui/formatEventTime.ts', () => {
  it('formats a valid ISO timestamp as a clock time', () => {
    expect(formatEventTime('2026-06-16T10:32:14.000Z')).toMatch(/^\d{2}:\d{2}:\d{2}$/);
  });

  it('returns the raw value when it cannot be parsed', () => {
    expect(formatEventTime('not-a-date')).toBe('not-a-date');
  });
});
