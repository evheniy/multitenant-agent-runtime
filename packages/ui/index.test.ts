import { describe, expect, it } from '@jest/globals';

import * as ui from './index.js';

describe('packages/ui/index.ts', () => {
  it('re-exports the public UI surface', () => {
    expect(Object.keys(ui).sort()).toEqual([
      'App',
      'StatusBadge',
      'approveTenantRun',
      'checkApiHealth',
      'cockpitApi',
      'createServiceLinks',
      'createTenantRun',
      'errorMessage',
      'formatEventTime',
      'getHealthLabel',
      'getStatusLabel',
      'getTenantRun',
      'isTerminalStatus',
      'listTenantRuns',
      'rejectTenantRun',
      'shortenRunId',
      'tenants',
    ]);
  });
});
