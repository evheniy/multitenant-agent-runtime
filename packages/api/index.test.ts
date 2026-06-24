import { describe, expect, it } from '@jest/globals';

import * as api from './index.js';

describe('packages/api/index.ts', () => {
  it('re-exports every handler', () => {
    expect(Object.keys(api).sort()).toEqual([
      'approveTenantRun',
      'archiveRegisteredTenantAgent',
      'archiveTenantAgent',
      'clearAgentRegistry',
      'clearRunRegistry',
      'createRegisteredTenantAgent',
      'createRun',
      'createTemporalClient',
      'createTenantAgent',
      'createTenantRun',
      'createWorkflowId',
      'getRegisteredRun',
      'getRegisteredTenantAgent',
      'getRegisteredTenantAgentStatus',
      'getRegisteredTenantRun',
      'getRun',
      'getTemporalClient',
      'getTenantAgent',
      'getTenantAgentStatus',
      'getTenantRun',
      'listRegisteredTenantAgents',
      'listRegisteredTenantRuns',
      'listTenantAgents',
      'listTenantRuns',
      'openApiDocument',
      'registerTenantRun',
      'rejectTenantRun',
      'reportRegisteredTenantAgentStatus',
      'reportTenantAgentStatus',
      'resetTemporalClient',
      'scalarPage',
      'streamRun',
      'updateRegisteredTenantAgent',
      'updateTenantAgent',
    ]);
  });
});
