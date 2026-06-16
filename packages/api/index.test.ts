import { describe, expect, it } from '@jest/globals';

import * as api from './index.js';

describe('packages/api/index.ts', () => {
  it('re-exports every handler', () => {
    expect(Object.keys(api).sort()).toEqual([
      'createTenantRun',
      'getTenantRun',
      'listTenantRuns',
      'openApiDocument',
      'scalarPage',
    ]);
  });
});
