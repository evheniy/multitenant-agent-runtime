import { describe, expect, it } from '@jest/globals';

import { tenants } from './tenants.js';

describe('packages/ui/tenants.ts', () => {
  it('exposes the demo tenants', () => {
    expect(tenants).toEqual(['tenant-a', 'tenant-b', 'tenant-c']);
  });
});
