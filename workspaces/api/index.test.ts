import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import type { APIGatewayProxyEvent } from '@vyriy/router';
import type { HandlerResult } from '@p/api';

const apiMock = jest.fn((handler) => ({
  handler,
}));
const serverMock = jest.fn();
const listTenantRunsMock = jest.fn(
  (tenantId: string): Promise<HandlerResult> => Promise.resolve({ body: JSON.stringify({ tenantId, runs: [] }) }),
);
const createTenantRunMock = jest.fn(
  (tenantId: string, body: string | null): Promise<HandlerResult> =>
    Promise.resolve({
      body: JSON.stringify({
        tenantId,
        body,
        runId: 'run-a',
        workflowId: `${tenantId}:run-a`,
        status: 'running',
      }),
    }),
);
const createRunMock = jest.fn(
  (body: string | null): Promise<HandlerResult> =>
    Promise.resolve({
      body: JSON.stringify({
        body,
        runId: 'run-a',
        workflowId: 'demo:run-a',
        status: 'started',
      }),
    }),
);
const getRunMock = jest.fn(
  (runId: string): Promise<HandlerResult> => Promise.resolve({ body: JSON.stringify({ runId }) }),
);
const streamRunMock = jest.fn(
  (runId: string): Promise<HandlerResult> =>
    Promise.resolve({
      body: `event: status\ndata: ${JSON.stringify({ runId })}\n\n`,
      headers: {
        'content-type': 'text/event-stream',
      },
    }),
);
const getTenantRunMock = jest.fn(
  (tenantId: string, runId: string): Promise<HandlerResult> =>
    Promise.resolve({ body: JSON.stringify({ tenantId, runId }) }),
);
const approveTenantRunMock = jest.fn(
  (tenantId: string, runId: string): Promise<HandlerResult> =>
    Promise.resolve({ body: JSON.stringify({ tenantId, runId, status: 'completed' }) }),
);
const rejectTenantRunMock = jest.fn(
  (tenantId: string, runId: string): Promise<HandlerResult> =>
    Promise.resolve({ body: JSON.stringify({ tenantId, runId, status: 'rejected' }) }),
);
const listTenantAgentsMock = jest.fn(
  (tenantId: string): Promise<HandlerResult> => Promise.resolve({ body: JSON.stringify({ tenantId, agents: [] }) }),
);
const createTenantAgentMock = jest.fn(
  (tenantId: string, body: string | null): Promise<HandlerResult> =>
    Promise.resolve({ body: JSON.stringify({ tenantId, body, id: 'agent-a' }), statusCode: 201 }),
);
const getTenantAgentMock = jest.fn(
  (tenantId: string, agentId: string): Promise<HandlerResult> =>
    Promise.resolve({ body: JSON.stringify({ tenantId, id: agentId }) }),
);
const updateTenantAgentMock = jest.fn(
  (tenantId: string, agentId: string, body: string | null): Promise<HandlerResult> =>
    Promise.resolve({ body: JSON.stringify({ tenantId, id: agentId, body }) }),
);
const archiveTenantAgentMock = jest.fn(
  (tenantId: string, agentId: string): Promise<HandlerResult> =>
    Promise.resolve({ body: JSON.stringify({ tenantId, id: agentId, lifecycleState: 'archived' }) }),
);
const getTenantAgentStatusMock = jest.fn(
  (tenantId: string, agentId: string): Promise<HandlerResult> =>
    Promise.resolve({ body: JSON.stringify({ tenantId, agentId, computedStatus: 'unknown' }) }),
);
const reportTenantAgentStatusMock = jest.fn(
  (tenantId: string, agentId: string, body: string | null): Promise<HandlerResult> =>
    Promise.resolve({
      body: JSON.stringify({
        tenantId,
        agentId,
        body,
        computedStatus: 'running',
      }),
    }),
);
const openApiDocumentMock = jest.fn(
  (): Promise<HandlerResult> =>
    Promise.resolve({
      body: JSON.stringify({
        paths: {
          '/runs': {},
          '/runs/{runId}': {},
          '/runs/{runId}/stream': {},
          '/api/tenants/{tenantId}/runs': {},
          '/api/tenants/{tenantId}/runs/{runId}': {},
          '/api/tenants/{tenantId}/runs/{runId}/approve': {},
          '/api/tenants/{tenantId}/runs/{runId}/reject': {},
        },
        components: {
          parameters: {
            TenantId: {},
            RunId: {},
          },
          schemas: {
            Run: {},
            RunList: {},
          },
        },
      }),
    }),
);
const scalarPageMock = jest.fn(
  (): Promise<HandlerResult> =>
    Promise.resolve({
      body: "Scalar.createApiReference('#app', { url: '/openapi.json' })",
      headers: {
        'content-type': 'text/html; charset=utf-8',
      },
      statusCode: 200,
    }),
);

jest.mock('@vyriy/handler', () => ({
  api: apiMock,
}));

jest.mock('@vyriy/server', () => ({
  server: serverMock,
}));

jest.mock('@p/api', () => ({
  approveTenantRun: approveTenantRunMock,
  archiveTenantAgent: archiveTenantAgentMock,
  createTenantAgent: createTenantAgentMock,
  createRun: createRunMock,
  createTenantRun: createTenantRunMock,
  getTenantAgent: getTenantAgentMock,
  getTenantAgentStatus: getTenantAgentStatusMock,
  getRun: getRunMock,
  getTenantRun: getTenantRunMock,
  listTenantAgents: listTenantAgentsMock,
  listTenantRuns: listTenantRunsMock,
  openApiDocument: openApiDocumentMock,
  rejectTenantRun: rejectTenantRunMock,
  reportTenantAgentStatus: reportTenantAgentStatusMock,
  scalarPage: scalarPageMock,
  streamRun: streamRunMock,
  updateTenantAgent: updateTenantAgentMock,
}));

describe('workspaces/api/index.ts', () => {
  beforeEach(() => {
    jest.resetModules();
    jest.clearAllMocks();
  });

  const getEvent = (path: string, method = 'GET', body: string | null = null): APIGatewayProxyEvent =>
    ({
      body,
      headers: {},
      httpMethod: method,
      path,
      pathParameters: null,
      queryStringParameters: null,
    }) as APIGatewayProxyEvent;

  it('starts the server with the API router handler', async () => {
    await import('./index.js');

    expect(apiMock).toHaveBeenCalledTimes(1);
    expect(serverMock).toHaveBeenCalledTimes(1);
    expect(serverMock).toHaveBeenCalledWith(apiMock.mock.results[0]?.value);

    const handler = apiMock.mock.calls[0]?.[0] as (event: APIGatewayProxyEvent) => Promise<{
      body: string;
      headers?: Record<string, string>;
      statusCode: number;
    }>;

    const openApiResponse = await handler(getEvent('/openapi.json'));

    expect(openApiResponse).toEqual({
      body: expect.any(String),
      statusCode: 200,
    });

    const openApiDocument = JSON.parse(openApiResponse.body) as {
      paths: Record<string, unknown>;
      components: { parameters: Record<string, unknown>; schemas: Record<string, unknown> };
    };

    expect(Object.keys(openApiDocument.paths)).toEqual([
      '/runs',
      '/runs/{runId}',
      '/runs/{runId}/stream',
      '/api/tenants/{tenantId}/runs',
      '/api/tenants/{tenantId}/runs/{runId}',
      '/api/tenants/{tenantId}/runs/{runId}/approve',
      '/api/tenants/{tenantId}/runs/{runId}/reject',
    ]);
    expect(Object.keys(openApiDocument.components.schemas)).toEqual(['Run', 'RunList']);
    expect(Object.keys(openApiDocument.components.parameters)).toEqual(['TenantId', 'RunId']);

    await expect(handler(getEvent('/runs', 'POST', JSON.stringify({ input: 'Analyze this task' })))).resolves.toEqual({
      body: JSON.stringify({
        body: JSON.stringify({ input: 'Analyze this task' }),
        runId: 'run-a',
        workflowId: 'demo:run-a',
        status: 'started',
      }),
      statusCode: 200,
    });
    expect(createRunMock).toHaveBeenCalledWith(JSON.stringify({ input: 'Analyze this task' }));

    await handler(getEvent('/runs', 'POST'));
    expect(createRunMock).toHaveBeenCalledWith(null);

    await expect(handler(getEvent('/runs/run-a'))).resolves.toEqual({
      body: JSON.stringify({ runId: 'run-a' }),
      statusCode: 200,
    });
    expect(getRunMock).toHaveBeenCalledWith('run-a');

    await expect(handler(getEvent('/runs/run-a/stream'))).resolves.toEqual({
      body: 'event: status\ndata: {"runId":"run-a"}\n\n',
      headers: {
        'content-type': 'text/event-stream',
      },
      statusCode: 200,
    });
    expect(streamRunMock).toHaveBeenCalledWith('run-a');

    const docsResponse = await handler(getEvent('/'));

    expect(docsResponse).toEqual({
      body: expect.stringContaining("Scalar.createApiReference('#app', { url: '/openapi.json' })"),
      headers: {
        'content-type': 'text/html; charset=utf-8',
      },
      statusCode: 200,
    });

    // `/healthcheck` is handled by the real `api()` wrapper (mocked here), so the
    // router alone treats it as Not Found.
    await expect(handler(getEvent('/healthcheck'))).resolves.toEqual({
      body: JSON.stringify({
        message: 'Not Found',
      }),
      statusCode: 404,
    });

    await expect(handler(getEvent('/api/tenants/tenant-a/runs'))).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', runs: [] }),
      statusCode: 200,
    });
    expect(listTenantRunsMock).toHaveBeenCalledWith('tenant-a');

    await expect(
      handler(getEvent('/api/tenants/tenant-a/runs', 'POST', JSON.stringify({ task: 'Prepare customer report' }))),
    ).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        body: JSON.stringify({ task: 'Prepare customer report' }),
        runId: 'run-a',
        workflowId: 'tenant-a:run-a',
        status: 'running',
      }),
      statusCode: 200,
    });
    expect(createTenantRunMock).toHaveBeenCalledWith(
      'tenant-a',
      JSON.stringify({
        task: 'Prepare customer report',
      }),
    );

    await handler(getEvent('/api/tenants/tenant-a/runs', 'POST'));
    expect(createTenantRunMock).toHaveBeenCalledWith('tenant-a', null);

    await expect(handler(getEvent('/api/tenants/tenant-a/agents'))).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', agents: [] }),
      statusCode: 200,
    });
    expect(listTenantAgentsMock).toHaveBeenCalledWith('tenant-a');

    await expect(
      handler(getEvent('/api/tenants/tenant-a/agents', 'POST', JSON.stringify({ name: 'Lease Agent', type: 'lease' }))),
    ).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        body: JSON.stringify({ name: 'Lease Agent', type: 'lease' }),
        id: 'agent-a',
      }),
      statusCode: 201,
    });
    expect(createTenantAgentMock).toHaveBeenCalledWith(
      'tenant-a',
      JSON.stringify({ name: 'Lease Agent', type: 'lease' }),
    );

    await handler(getEvent('/api/tenants/tenant-a/agents', 'POST'));
    expect(createTenantAgentMock).toHaveBeenCalledWith('tenant-a', null);

    await expect(handler(getEvent('/api/tenants/tenant-a/agents/agent-a'))).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', id: 'agent-a' }),
      statusCode: 200,
    });
    expect(getTenantAgentMock).toHaveBeenCalledWith('tenant-a', 'agent-a');

    await expect(
      handler(getEvent('/api/tenants/tenant-a/agents/agent-a', 'PATCH', JSON.stringify({ type: 'generic' }))),
    ).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        id: 'agent-a',
        body: JSON.stringify({ type: 'generic' }),
      }),
      statusCode: 200,
    });
    expect(updateTenantAgentMock).toHaveBeenCalledWith('tenant-a', 'agent-a', JSON.stringify({ type: 'generic' }));

    await handler(getEvent('/api/tenants/tenant-a/agents/agent-a', 'PATCH'));
    expect(updateTenantAgentMock).toHaveBeenCalledWith('tenant-a', 'agent-a', null);

    await expect(handler(getEvent('/api/tenants/tenant-a/agents/agent-a/archive', 'DELETE'))).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', id: 'agent-a', lifecycleState: 'archived' }),
      statusCode: 200,
    });
    expect(archiveTenantAgentMock).toHaveBeenCalledWith('tenant-a', 'agent-a');

    await expect(handler(getEvent('/api/tenants/tenant-a/agents/agent-a/status'))).resolves.toEqual({
      body: JSON.stringify({ tenantId: 'tenant-a', agentId: 'agent-a', computedStatus: 'unknown' }),
      statusCode: 200,
    });
    expect(getTenantAgentStatusMock).toHaveBeenCalledWith('tenant-a', 'agent-a');

    await expect(
      handler(
        getEvent('/api/internal/tenants/tenant-a/agents/agent-a/status', 'POST', JSON.stringify({ status: 'running' })),
      ),
    ).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        agentId: 'agent-a',
        body: JSON.stringify({ status: 'running' }),
        computedStatus: 'running',
      }),
      statusCode: 200,
    });
    expect(reportTenantAgentStatusMock).toHaveBeenCalledWith(
      'tenant-a',
      'agent-a',
      JSON.stringify({ status: 'running' }),
    );

    await handler(getEvent('/api/internal/tenants/tenant-a/agents/agent-a/status', 'POST'));
    expect(reportTenantAgentStatusMock).toHaveBeenCalledWith('tenant-a', 'agent-a', null);

    await expect(handler(getEvent('/api/tenants/tenant-a/runs/run-a'))).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runId: 'run-a',
      }),
      statusCode: 200,
    });
    expect(getTenantRunMock).toHaveBeenCalledWith('tenant-a', 'run-a');

    await expect(handler(getEvent('/api/tenants/tenant-a/runs/run-a/approve', 'POST'))).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runId: 'run-a',
        status: 'completed',
      }),
      statusCode: 200,
    });
    expect(approveTenantRunMock).toHaveBeenCalledWith('tenant-a', 'run-a');

    await expect(handler(getEvent('/api/tenants/tenant-a/runs/run-a/reject', 'POST'))).resolves.toEqual({
      body: JSON.stringify({
        tenantId: 'tenant-a',
        runId: 'run-a',
        status: 'rejected',
      }),
      statusCode: 200,
    });
    expect(rejectTenantRunMock).toHaveBeenCalledWith('tenant-a', 'run-a');
  });
});
