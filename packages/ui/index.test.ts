import { describe, expect, it } from '@jest/globals';

import * as ui from './index.js';

describe('packages/ui/index.ts', () => {
  it('re-exports the public UI surface', () => {
    expect(Object.keys(ui).sort()).toEqual([
      'AgentStatusBadge',
      'App',
      'StatusBadge',
      'agentRegistryApi',
      'approveTenantRun',
      'archiveTenantAgent',
      'checkApiHealth',
      'cockpitApi',
      'createServiceLinks',
      'createTenantAgent',
      'createTenantRun',
      'errorMessage',
      'formatEventTime',
      'getHealthLabel',
      'getStatusLabel',
      'getTenantAgent',
      'getTenantAgentStatus',
      'getTenantRun',
      'isTerminalStatus',
      'listTenantAgents',
      'listTenantRuns',
      'rejectTenantRun',
      'shortenRunId',
      'tenants',
      'updateTenantAgent',
    ]);
  });
});
