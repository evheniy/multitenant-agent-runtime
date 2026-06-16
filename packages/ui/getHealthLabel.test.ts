import { describe, expect, it } from '@jest/globals';

import { getHealthLabel } from './getHealthLabel.js';

describe('packages/ui/getHealthLabel.ts', () => {
  it('formats every health state', () => {
    expect(getHealthLabel('loading')).toBe('checking...');
    expect(getHealthLabel('ok')).toBe('online');
    expect(getHealthLabel('error')).toBe('unavailable');
  });
});
