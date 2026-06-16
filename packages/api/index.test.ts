import { describe, expect, it } from '@jest/globals';

import * as api from './index.js';

describe('packages/api/index.ts', () => {
  it('re-exports every handler', () => {
    expect(Object.keys(api).sort()).toEqual([
      'approveTenantRun',
      'clearRunRegistry',
      'createTemporalClient',
      'createTenantRun',
      'createWorkflowId',
      'getRegisteredTenantRun',
      'getTemporalClient',
      'getTenantRun',
      'listRegisteredTenantRuns',
      'listTenantRuns',
      'openApiDocument',
      'registerTenantRun',
      'rejectTenantRun',
      'resetTemporalClient',
      'scalarPage',
    ]);
  });
});
