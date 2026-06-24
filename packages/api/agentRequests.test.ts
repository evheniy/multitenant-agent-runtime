import { describe, expect, it } from '@jest/globals';

import { readAgentCreateRequest, readAgentStatusRequest, readAgentUpdateRequest } from './agentRequests.js';

describe('packages/api/agentRequests.ts', () => {
  it('parses valid create, update, and status requests', () => {
    expect(readAgentCreateRequest(JSON.stringify({ name: ' Agent ', type: 'generic', description: ' Demo ' }))).toEqual(
      {
        name: 'Agent',
        type: 'generic',
        description: 'Demo',
      },
    );
    expect(readAgentCreateRequest(JSON.stringify({ name: 'Agent', type: 'lease', description: '' }))).toEqual({
      name: 'Agent',
      type: 'lease',
    });
    expect(readAgentUpdateRequest(JSON.stringify({ name: ' Updated ', type: 'lease', description: ' Next ' }))).toEqual(
      {
        name: 'Updated',
        type: 'lease',
        description: 'Next',
      },
    );
    expect(readAgentUpdateRequest(JSON.stringify({ description: '' }))).toEqual({ description: '' });
    expect(
      readAgentStatusRequest(
        JSON.stringify({
          status: 'error',
          message: ' Broken ',
          lastHeartbeatAt: '2026-06-24T10:00:00.000Z',
        }),
      ),
    ).toEqual({
      status: 'error',
      message: 'Broken',
      lastHeartbeatAt: '2026-06-24T10:00:00.000Z',
    });
    expect(readAgentStatusRequest(JSON.stringify({ status: 'idle', message: '' }))).toEqual({ status: 'idle' });
  });

  it('rejects empty, malformed, array, and invalid request bodies', () => {
    expect(readAgentCreateRequest(null)).toBeUndefined();
    expect(readAgentCreateRequest('{')).toBeUndefined();
    expect(readAgentCreateRequest('[]')).toBeUndefined();
    expect(readAgentCreateRequest(JSON.stringify({ name: 'Agent', type: 'worker' }))).toBeUndefined();
    expect(readAgentCreateRequest(JSON.stringify({ name: '   ', type: 'lease' }))).toBeUndefined();
    expect(readAgentCreateRequest(JSON.stringify({ type: 'lease' }))).toBeUndefined();

    expect(readAgentUpdateRequest(null)).toBeUndefined();
    expect(readAgentUpdateRequest('{')).toBeUndefined();
    expect(readAgentUpdateRequest('[]')).toBeUndefined();
    expect(readAgentUpdateRequest(JSON.stringify({ name: '', type: 'lease' }))).toBeUndefined();
    expect(readAgentUpdateRequest(JSON.stringify({ type: 'worker' }))).toBeUndefined();

    expect(readAgentStatusRequest(null)).toBeUndefined();
    expect(readAgentStatusRequest('{')).toBeUndefined();
    expect(readAgentStatusRequest('[]')).toBeUndefined();
    expect(readAgentStatusRequest(JSON.stringify({ status: 'paused' }))).toBeUndefined();
  });
});
