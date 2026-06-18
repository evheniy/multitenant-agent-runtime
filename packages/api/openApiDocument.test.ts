import { describe, expect, it } from '@jest/globals';

import { openApiDocument } from './openApiDocument.js';

describe('packages/api/openApiDocument.ts', () => {
  it('describes the tenant/run endpoints', async () => {
    const result = await openApiDocument();

    const document = JSON.parse(result.body) as {
      openapi: string;
      paths: Record<string, unknown>;
      components: {
        parameters: Record<string, unknown>;
        schemas: Record<string, unknown>;
      };
    };

    expect(document.openapi).toBe('3.0.0');
    expect(document).toEqual(
      expect.objectContaining({
        servers: [
          {
            url: 'http://localhost:4000',
            description: 'Local API server',
          },
        ],
      }),
    );
    expect(Object.keys(document.paths)).toEqual([
      '/runs',
      '/runs/{runId}',
      '/runs/{runId}/stream',
      '/api/tenants/{tenantId}/runs',
      '/api/tenants/{tenantId}/runs/{runId}',
      '/api/tenants/{tenantId}/runs/{runId}/approve',
      '/api/tenants/{tenantId}/runs/{runId}/reject',
    ]);
    expect(Object.keys(document.components.schemas)).toEqual([
      'Acknowledgement',
      'AgentRunEvent',
      'CreateRunRequest',
      'DemoCreateRunResponse',
      'CreateRunResponse',
      'TraceEvent',
      'Run',
      'RunList',
    ]);
    expect(Object.keys(document.components.parameters)).toEqual(['TenantId', 'RunId']);
  });
});
