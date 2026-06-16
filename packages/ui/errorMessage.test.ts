import { describe, expect, it } from '@jest/globals';

import { errorMessage } from './errorMessage.js';

describe('packages/ui/errorMessage.ts', () => {
  it('uses the Error message', () => {
    expect(errorMessage(new Error('boom'))).toBe('boom');
  });

  it('uses a string value directly', () => {
    expect(errorMessage('offline')).toBe('offline');
  });

  it('falls back for empty errors and other values', () => {
    expect(errorMessage(new Error(''))).toBe('Something went wrong');
    expect(errorMessage('')).toBe('Something went wrong');
    expect(errorMessage(undefined, 'custom')).toBe('custom');
  });
});
